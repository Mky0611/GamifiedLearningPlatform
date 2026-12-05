import argparse
import os
import re
import subprocess
import sys
import threading
import time

# Ensure line-buffered real-time output even when launched without `python -u`
for _stream in (sys.stdout, sys.stderr):
    try:
        _stream.reconfigure(encoding='utf-8', errors='replace', line_buffering=True)
    except Exception:
        pass

# High-risk key patterns in properties, YAML, JSON, and env files
SENSITIVE_KEY_RE = re.compile(
    r'(?i)(?:password|passwd|pwd|secret|api[_-]?key|access[_-]?token|auth[_-]?token|jwt[_-]?secret|db[_-]?pass)'
)

# Placeholders that are legitimate template indicators
COMMON_PLACEHOLDERS = {
    '', 'your_password_here', 'your_secure_db_password_here', 'changeme', 'change_me',
    'password_placeholder', 'dummy', 'todo', 'null', 'undefined', 'placeholder',
    'your_api_key_here', 'your_secret_here', '<password>', '<mat_khau_cua_ban>'
}

# Regex for common explicit secret formats
EXPLICIT_SECRET_PATTERNS = [
    (re.compile(r'ghp_[0-9a-zA-Z]{36}'), 'GitHub PAT (classic)'),
    (re.compile(r'github_pat_[0-9a-zA-Z_]{82}'), 'GitHub PAT (fine-grained)'),
    (re.compile(r'AIza[0-9A-Za-z\-_]{32,45}'), 'Google API Key'),
    (re.compile(r'AKIA[0-9A-Z]{16}'), 'AWS Access Key ID'),
    (re.compile(r'xox[baprs]-[0-9a-zA-Z]{10,48}'), 'Slack Token'),
    (re.compile(r'-----BEGIN (?:[A-Z ]+ )?PRIVATE KEY-----'), 'Private Key Header'),
    (re.compile(r'(?:jdbc:[a-z]+://|[a-z]+://)[^/\s:@]+:([^/\s:@]+)@[^/\s]+'), 'Connection URI with embedded password'),
    (re.compile(r'eyJ[A-Za-z0-9-_]{10,}\.eyJ[A-Za-z0-9-_]{10,}\.[A-Za-z0-9-_]+'), 'JWT Token string'),
]

IGNORE_FILES = {
    'phaser.min.js', 'package-lock.json', 'node_modules',
    'git_security_scanner.py', 'test_security_scanner.py'
}

DEFAULT_EXCLUDE_DIRS = {
    '.git', 'node_modules', 'target', 'build', 'dist', '.system_generated',
    '__pycache__', '.venv', 'venv', '.idea', '.vscode', '.vercel',
    'test_output', 'UI Extra', 'qa-reports',
    'Cache_Data', 'Code Cache', 'Service Worker', 'Safe Browsing',
    'optimization_guide_model_store', 'OnDeviceHeadSuggestModel'
}

BINARY_EXTENSIONS = {
    '.png', '.jpg', '.jpeg', '.gif', '.webp', '.ico', '.bmp',
    '.jar', '.war', '.class', '.exe', '.dll', '.so', '.dylib',
    '.pdf', '.zip', '.gz', '.tar', '.7z', '.pyc', '.pyo',
    '.tflite', '.bin', '.model', '.pak', '.ldb', '.wal',
    '.crdownload', '.dat', '.woff', '.woff2', '.ttf', '.eot',
    '.otf', '.mp3', '.wav', '.ogg', '.mp4', '.webm', '.db', '.sqlite'
}

ENV_ALLOWLIST_FILES = {
    '.env', '.env.local', '.env.development', '.env.production',
    '.env.test', 'application-local.properties'
}

DEFAULT_MAX_FILE_BYTES = 1 * 1024 * 1024  # 1 MB
MAX_LINE_LENGTH = 8192
HEARTBEAT_EVERY_FILES = 100
HEARTBEAT_INTERVAL_SEC = 2.0


def mask_secret(value: str) -> str:
    """Mask secret value so it is never printed in plaintext in logs or terminal."""
    if not value:
        return "[EMPTY]"
    v = value.strip()
    if len(v) <= 4:
        return "***[REDACTED]***"
    return f"{v[:2]}***[REDACTED]***{v[-2:]}"


def is_placeholder(val: str) -> bool:
    """Check if value is an obvious documentation or template placeholder."""
    v = val.strip().strip('"\'')
    if not v:
        return True
    if v.lower() in COMMON_PLACEHOLDERS:
        return True
    if (v.startswith('<') and v.endswith('>')) or (v.startswith('[') and v.endswith(']')):
        return True
    if 'placeholder' in v.lower() or 'example' in v.lower() or 'your_' in v.lower():
        if len(v) < 35 and not any(c in v for c in ['/', '+', '=']):
            return True
    return False


def inspect_line(line: str):
    """
    Analyze a single line of code or configuration for sensitive patterns.
    Returns a list of tuples: (pattern_name, masked_snippet).
    """
    findings = []
    if len(line) > MAX_LINE_LENGTH:
        line = line[:MAX_LINE_LENGTH]
    stripped = line.strip()
    if not stripped:
        return findings

    # 1. Check explicit secret patterns (Cloud tokens, private keys, URI credentials)
    for pattern, desc in EXPLICIT_SECRET_PATTERNS:
        for match in pattern.finditer(line):
            matched_str = match.group(0)
            if desc == 'Connection URI with embedded password':
                pwd = match.group(1)
                if not is_placeholder(pwd):
                    findings.append((desc, f"URI with password: {mask_secret(pwd)}"))
            else:
                findings.append((desc, mask_secret(matched_str)))

    # 2. Check Key-Value assignments (properties, YAML, JSON, .env)
    kv_match = re.search(r'(?<!\$\{)["\']?([a-zA-Z0-9_.\-]+)["\']?\s*[:=]\s*(.+)', stripped)
    if kv_match and not stripped.startswith('|'):
        key = kv_match.group(1)
        raw_val = kv_match.group(2).strip()

        val = raw_val
        if ' #' in val:
            val = val.split(' #', 1)[0].strip()
        elif ' //' in val:
            val = val.split(' //', 1)[0].strip()

        val = val.rstrip(';,').strip('"\'')

        if SENSITIVE_KEY_RE.search(key):
            env_var_match = re.search(r'\$\{([^:}]+)(?::(.*))?\}', val)
            if env_var_match:
                default_val = env_var_match.group(2)
                if default_val is not None and default_val != '' and not is_placeholder(default_val):
                    findings.append((
                        'Env var with hardcoded secret default',
                        f"Key: {key} -> default: {mask_secret(default_val)}"
                    ))
            else:
                if not ('type=' in stripped or 'for=' in stripped or '<input' in stripped):
                    if not is_placeholder(val):
                        findings.append((
                            'Hardcoded sensitive assignment',
                            f"Key: {key} -> {mask_secret(val)}"
                        ))

    return findings


def _norm_parts(path: str):
    norm = os.path.normpath(path)
    return [p for p in norm.split(os.sep) if p and p != '.']


def _has_excluded_dir(path: str, exclude_dirs: set) -> bool:
    return any(part in exclude_dirs for part in _norm_parts(path))


def _is_binary_content(path: str, sniff_bytes: int = 8192) -> bool:
    with open(path, 'rb') as bf:
        chunk = bf.read(sniff_bytes)
    if not chunk:
        return False
    if b'\x00' in chunk:
        return True
    return False


def _run_git_list(args, timeout_sec: int = 10):
    proc = subprocess.Popen(
        args,
        stdout=subprocess.PIPE,
        stderr=subprocess.DEVNULL
    )
    timer = threading.Timer(timeout_sec, proc.kill)
    timer.start()
    try:
        out, _ = proc.communicate()
    finally:
        timer.cancel()
    if proc.returncode != 0:
        return None
    return [p.decode('utf-8', errors='replace') for p in out.split(b'\x00') if p]


def collect_candidate_files(
    paths=None,
    tracked_only: bool = False,
    include_qa_reports: bool = False,
    include_ignored_env: bool = False,
):
    exclude_dirs = set(DEFAULT_EXCLUDE_DIRS)
    if include_qa_reports:
        exclude_dirs.discard('qa-reports')

    candidates = []
    seen = set()

    def _add(p: str):
        norm = os.path.normpath(p)
        if norm not in seen:
            seen.add(norm)
            candidates.append(norm)

    if paths:
        for target in paths:
            if not os.path.exists(target) or os.path.islink(target):
                continue
            if os.path.isfile(target):
                _add(target)
                continue
            for root, dirs, files in os.walk(target, followlinks=False):
                dirs[:] = sorted(
                    d for d in dirs
                    if d not in exclude_dirs and not os.path.islink(os.path.join(root, d))
                )
                for f in sorted(files):
                    fp = os.path.join(root, f)
                    if not os.path.islink(fp):
                        _add(fp)
        return candidates

    tracked = _run_git_list(['git', 'ls-files', '-z'])
    if tracked is None:
        # Fallback if executed outside a git worktree: pruned walk
        return collect_candidate_files(
            paths=['.'],
            include_qa_reports=include_qa_reports,
            include_ignored_env=include_ignored_env,
        )

    for p in tracked:
        if not _has_excluded_dir(p, exclude_dirs) and os.path.isfile(p) and not os.path.islink(p):
            _add(p)

    if not tracked_only:
        untracked = _run_git_list(['git', 'ls-files', '-z', '--others', '--exclude-standard']) or []
        for p in untracked:
            if not _has_excluded_dir(p, exclude_dirs) and os.path.isfile(p) and not os.path.islink(p):
                _add(p)

    if include_ignored_env:
        for env_name in sorted(ENV_ALLOWLIST_FILES):
            if os.path.isfile(env_name) and not os.path.islink(env_name):
                _add(env_name)

    return candidates


def scan_working_tree(
    paths=None,
    tracked_only: bool = False,
    include_qa_reports: bool = False,
    include_ignored_env: bool = False,
    max_size_bytes: int = DEFAULT_MAX_FILE_BYTES,
    per_file_warn_sec: float = 1.5,
):
    print("=== SCANNING WORKING TREE ===", flush=True)
    t0 = time.perf_counter()
    last_hb = t0

    candidates = collect_candidate_files(
        paths=paths,
        tracked_only=tracked_only,
        include_qa_reports=include_qa_reports,
        include_ignored_env=include_ignored_env,
    )
    total = len(candidates)

    scanned = 0
    findings_count = 0
    errors = 0
    skipped = {'ignore_name': 0, 'binary': 0, 'oversized': 0}

    for idx, path in enumerate(candidates, 1):
        fname = os.path.basename(path)
        if fname in IGNORE_FILES:
            skipped['ignore_name'] += 1
            continue

        _, ext = os.path.splitext(fname.lower())
        if ext in BINARY_EXTENSIONS:
            skipped['binary'] += 1
            continue

        try:
            fsize = os.path.getsize(path)
            if fsize > max_size_bytes:
                skipped['oversized'] += 1
                print(f"[SKIP_SIZE] {path} | size={fsize} bytes (> {max_size_bytes})", flush=True)
                continue

            if _is_binary_content(path):
                skipped['binary'] += 1
                continue

            tf0 = time.perf_counter()
            scanned += 1
            with open(path, 'r', encoding='utf-8', errors='ignore') as fl:
                for line_no, line in enumerate(fl, 1):
                    for desc, masked in inspect_line(line):
                        findings_count += 1
                        print(f"[FOUND] {path}:{line_no} | {desc} | {masked}", flush=True)
            dt_file = time.perf_counter() - tf0
            if dt_file > per_file_warn_sec:
                print(f"[SLOW_WARN] {path} took {dt_file:.2f}s", flush=True)
        except Exception as exc:
            errors += 1
            print(f"[ERROR] {path} | {type(exc).__name__}: {exc}", flush=True)

        now = time.perf_counter()
        if (idx % HEARTBEAT_EVERY_FILES == 0) or (now - last_hb >= HEARTBEAT_INTERVAL_SEC):
            last_hb = now
            total_skipped = sum(skipped.values())
            print(
                f"[PROGRESS] Scanned {scanned}/{total} candidates | skipped {total_skipped} | "
                f"findings {findings_count} | elapsed {now - t0:.2f}s",
                flush=True,
            )

    elapsed = time.perf_counter() - t0
    total_skipped = sum(skipped.values())
    print(
        f"Working tree scan finished. scanned={scanned}/{total} skipped={total_skipped} "
        f"(binary={skipped['binary']}, oversized={skipped['oversized']}, ignore={skipped['ignore_name']}) "
        f"findings={findings_count} errors={errors} elapsed={elapsed:.2f}s",
        flush=True,
    )
    return {
        'candidates': total,
        'scanned': scanned,
        'skipped': total_skipped,
        'skipped_detail': skipped,
        'findings': findings_count,
        'errors': errors,
        'elapsed_s': round(elapsed, 3),
    }


def scan_git_history(
    max_commits: int = 100,
    timeout_sec: int = 25,
    scan_all_refs: bool = False,
):
    print("\n=== SCANNING GIT HISTORY ===", flush=True)
    t0 = time.perf_counter()

    cmd = ['git', 'log', '-p', '--no-ext-diff']
    if scan_all_refs:
        cmd.append('--all')
    if max_commits and max_commits > 0:
        cmd.append(f'-n{max_commits}')
    cmd.extend(['--', '.', ':!test_output', ':!qa-reports', ':!UI Extra', ':!*phaser.min.js'])

    proc = subprocess.Popen(
        cmd,
        stdout=subprocess.PIPE,
        stderr=subprocess.DEVNULL,
        text=True,
        encoding='utf-8',
        errors='ignore',
    )

    timed_out = False

    def _on_timeout():
        nonlocal timed_out
        timed_out = True
        try:
            proc.kill()
        except Exception:
            pass

    timer = threading.Timer(timeout_sec, _on_timeout)
    timer.start()

    matches = []
    current_commit = 'unknown'
    current_file = 'unknown'

    try:
        assert proc.stdout is not None
        for line in proc.stdout:
            if line.startswith('commit '):
                current_commit = line.split()[1]
            elif line.startswith('diff --git '):
                parts = line.strip().split()
                current_file = parts[-1] if parts else 'unknown'
            elif line.startswith('+') and not line.startswith('+++'):
                content = line[1:].strip()
                if any(ign in current_file for ign in IGNORE_FILES):
                    continue
                if os.path.splitext(current_file.lower())[1] in BINARY_EXTENSIONS:
                    continue
                for desc, masked in inspect_line(content):
                    matches.append((current_commit[:8], current_file, desc, masked))
        proc.wait(timeout=5)
    finally:
        timer.cancel()

    seen = set()
    for commit, file, desc, masked in matches:
        key = (commit, file, desc)
        if key not in seen:
            seen.add(key)
            print(f"[HISTORY] [{commit}] {file} | {desc} | {masked}", flush=True)

    elapsed = time.perf_counter() - t0
    status = 'TIMEOUT' if timed_out else 'OK'
    print(
        f"Git history scan finished ({status}). unique_findings={len(seen)} elapsed={elapsed:.2f}s",
        flush=True,
    )
    return {
        'findings': len(seen),
        'timed_out': timed_out,
        'errors': 1 if timed_out else 0,
        'elapsed_s': round(elapsed, 3),
    }


def parse_args(argv):
    parser = argparse.ArgumentParser(description='Lex Raid safe secret scanner')
    parser.add_argument('--test', action='store_true', help='Run unit tests')
    parser.add_argument('--path', nargs='*', help='Explicit file(s) or directories to scan')
    parser.add_argument('--tracked-only', action='store_true', help='Scan git tracked files only')
    parser.add_argument('--include-qa-reports', action='store_true', help='Include qa-reports directory')
    parser.add_argument('--include-ignored-env', action='store_true', help='Explicitly allowlist local .env files')
    parser.add_argument('--no-history', action='store_true', help='Skip git history scan')
    parser.add_argument('--all-refs', action='store_true', help='Include --all refs in git history scan')
    parser.add_argument('--max-commits', type=int, default=100, help='Max commits for git history scan')
    parser.add_argument('--history-timeout', type=int, default=25, help='Timeout seconds for git history scan')
    parser.add_argument('--max-size-bytes', type=int, default=DEFAULT_MAX_FILE_BYTES, help='Skip files above size')
    parser.add_argument('--fail-on-findings', action='store_true', help='Exit 1 if any findings are detected')
    return parser.parse_args(argv)


def main(argv=None):
    args = parse_args(sys.argv[1:] if argv is None else argv)
    if args.test:
        from test_security_scanner import run_tests
        run_tests()
        return 0

    t_total0 = time.perf_counter()
    wt = scan_working_tree(
        paths=args.path,
        tracked_only=args.tracked_only,
        include_qa_reports=args.include_qa_reports,
        include_ignored_env=args.include_ignored_env,
        max_size_bytes=args.max_size_bytes,
    )

    hist = {'findings': 0, 'timed_out': False, 'errors': 0, 'elapsed_s': 0.0}
    if not args.no_history and not args.path:
        hist = scan_git_history(
            max_commits=args.max_commits,
            timeout_sec=args.history_timeout,
            scan_all_refs=args.all_refs,
        )

    total_elapsed = round(time.perf_counter() - t_total0, 3)
    total_findings = wt['findings'] + hist['findings']
    total_errors = wt['errors'] + hist['errors']

    exit_code = 0
    if total_errors > 0:
        exit_code = 2
    elif args.fail_on_findings and total_findings > 0:
        exit_code = 1

    print(
        f"\n=== SCAN SUMMARY ===\n"
        f"scanned={wt['scanned']} skipped={wt['skipped']} findings={total_findings} "
        f"errors={total_errors} elapsed={total_elapsed}s exit_code={exit_code}",
        flush=True,
    )
    return exit_code


if __name__ == '__main__':
    sys.exit(main())
