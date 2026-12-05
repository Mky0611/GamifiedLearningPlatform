import unittest
import sys
import os

# Add tools directory to sys.path
sys.path.insert(0, os.path.dirname(__file__))
from git_security_scanner import (
    inspect_line,
    mask_secret,
    scan_working_tree,
    main as scanner_main,
)
import tempfile
import contextlib
import io

class TestSecurityScanner(unittest.TestCase):

    def test_positive_hardcoded_password_assignment(self):
        line = "spring.datasource.password=MySecretPassword123"
        findings = inspect_line(line)
        self.assertTrue(len(findings) > 0, "Should detect raw hardcoded password assignment")
        self.assertEqual(findings[0][0], "Hardcoded sensitive assignment")

    def test_positive_env_var_with_hardcoded_secret_default(self):
        line = "spring.datasource.password=${SPRING_DATASOURCE_PASSWORD:RealSecretDefault999}"
        findings = inspect_line(line)
        self.assertTrue(len(findings) > 0, "Should detect secret default inside ${VAR:DEFAULT}")
        self.assertEqual(findings[0][0], "Env var with hardcoded secret default")

    def test_positive_line_with_example_comment_but_real_secret(self):
        line = 'github_token = "ghp_111122223333444455556666777788889999" # this is an example for testing'
        findings = inspect_line(line)
        self.assertTrue(len(findings) > 0, "Should NOT skip line containing 'example' if it holds a real secret")
        descs = [f[0] for f in findings]
        self.assertTrue(any("GitHub PAT" in d for d in descs))

    def test_positive_connection_uri_embedded_password(self):
        line = "db.url=jdbc:postgresql://dbadmin:SuperSecretPass999@prod-db.internal:5432/main"
        findings = inspect_line(line)
        self.assertTrue(len(findings) > 0, "Should detect embedded password in connection URI")
        self.assertEqual(findings[0][0], "Connection URI with embedded password")

    def test_positive_google_api_key(self):
        line = 'const MAPS_KEY = "AIzaSyD-FakeSyntheticKeyTestingOnly123";'
        findings = inspect_line(line)
        self.assertTrue(len(findings) > 0, "Should detect Google API Key pattern")
        self.assertEqual(findings[0][0], "Google API Key")

    def test_positive_aws_key(self):
        line = "AWS_ACCESS_KEY_ID=AKIAIOSFODNN7EXAMPLE"
        findings = inspect_line(line)
        self.assertTrue(len(findings) > 0, "Should detect AWS Access Key ID")
        self.assertEqual(findings[0][0], "AWS Access Key ID")

    def test_positive_private_key_header(self):
        line = "-----BEGIN RSA PRIVATE KEY-----"
        findings = inspect_line(line)
        self.assertTrue(len(findings) > 0, "Should detect Private Key Header")
        self.assertEqual(findings[0][0], "Private Key Header")

    def test_positive_json_and_yaml_credentials(self):
        json_line = '"db_password": "MySecretPass_456",'
        yaml_line = "jwt_secret: TopSecretSigningKey999!"
        self.assertTrue(len(inspect_line(json_line)) > 0, "Should detect JSON password field")
        self.assertTrue(len(inspect_line(yaml_line)) > 0, "Should detect YAML secret key")

    def test_negative_safe_empty_env_placeholder(self):
        line = "spring.datasource.password=${SPRING_DATASOURCE_PASSWORD:}"
        findings = inspect_line(line)
        self.assertEqual(len(findings), 0, "Safe empty default in env var must not be flagged")

    def test_negative_safe_template_placeholder(self):
        line = "SPRING_DATASOURCE_PASSWORD=your_secure_db_password_here"
        findings = inspect_line(line)
        self.assertEqual(len(findings), 0, "Documented placeholder template must not be flagged")

    def test_negative_html_input(self):
        line = '<input type="password" id="loginPassword" name="password" required>'
        findings = inspect_line(line)
        self.assertEqual(len(findings), 0, "HTML input field must not be flagged")

    def test_negative_java_code_call(self):
        line = "user.setPasswordHash(passwordEncoder.encode(request.getPassword()));"
        findings = inspect_line(line)
        self.assertEqual(len(findings), 0, "Java code calling setPasswordHash must not be flagged")

    def test_masking_never_reveals_raw_secret(self):
        secret = "SuperSecret123"
        masked = mask_secret(secret)
        self.assertNotIn("Secret", masked)
        self.assertIn("***[REDACTED]***", masked)


class TestScannerSafetyAndScope(unittest.TestCase):

    def test_synthetic_fixture_detection_and_exit_code(self):
        with tempfile.TemporaryDirectory() as tmp:
            env_file = os.path.join(tmp, '.env')
            key_file = os.path.join(tmp, 'sample.txt')
            with open(env_file, 'w', encoding='utf-8') as f:
                f.write("TEST_DB_PASS=FakeUnitFixturePass987!\n")
            with open(key_file, 'w', encoding='utf-8') as f:
                f.write("-----BEGIN " + "RSA PRIVATE KEY-----\n")
            buf = io.StringIO()
            with contextlib.redirect_stdout(buf):
                rc_fail = scanner_main(['--path', tmp, '--no-history', '--fail-on-findings'])
                rc_adv = scanner_main(['--path', tmp, '--no-history'])
            out = buf.getvalue()
            self.assertEqual(rc_fail, 1)
            self.assertEqual(rc_adv, 0)
            self.assertIn('=== SCAN SUMMARY ===', out)
            self.assertIn('findings=2', out)

    def test_binary_and_excluded_dirs_skipped_safely(self):
        with tempfile.TemporaryDirectory() as tmp:
            ignored_sub = os.path.join(tmp, 'test_output')
            os.makedirs(ignored_sub)
            with open(os.path.join(ignored_sub, 'leak.txt'), 'w', encoding='utf-8') as f:
                f.write("api_key=FakeShouldBeExcluded12345\n")
            bin_path = os.path.join(tmp, 'blob.dat')
            with open(bin_path, 'wb') as f:
                f.write(b'\x00\x01\x02password=FakeBinaryIgnore999\x00')
            clean_txt = os.path.join(tmp, 'clean.properties')
            with open(clean_txt, 'w', encoding='utf-8') as f:
                f.write("spring.datasource.password=${SPRING_DATASOURCE_PASSWORD:}\n")
            buf = io.StringIO()
            with contextlib.redirect_stdout(buf):
                rc = scanner_main(['--path', tmp, '--no-history', '--fail-on-findings'])
            out = buf.getvalue()
            self.assertEqual(rc, 0)
            self.assertIn('findings=0', out)
            self.assertIn('binary=1', out)

    def test_oversized_file_skipped(self):
        with tempfile.TemporaryDirectory() as tmp:
            big = os.path.join(tmp, 'big.log')
            with open(big, 'w', encoding='utf-8') as f:
                f.write("x" * 2048)
            res = scan_working_tree(paths=[tmp], max_size_bytes=512)
            self.assertEqual(res['scanned'], 0)
            self.assertEqual(res['skipped_detail']['oversized'], 1)


def run_tests():
    loader = unittest.TestLoader()
    suite = unittest.TestSuite([
        loader.loadTestsFromTestCase(TestSecurityScanner),
        loader.loadTestsFromTestCase(TestScannerSafetyAndScope),
    ])
    runner = unittest.TextTestRunner(verbosity=2)
    result = runner.run(suite)
    if not result.wasSuccessful():
        sys.exit(1)

if __name__ == '__main__':
    run_tests()
