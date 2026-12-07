package org.example.config;

import org.junit.jupiter.api.Test;
import org.springframework.mock.env.MockEnvironment;

import java.nio.file.Files;
import java.nio.file.Path;

import static org.junit.jupiter.api.Assertions.*;

class DatasourceSafetyTest {

    @Test
    void devAndDefaultProfilesFailFastWhenDatasourceUrlMissingOrPointingToPrimaryDb() {
        MockEnvironment emptyDev = new MockEnvironment();
        emptyDev.setActiveProfiles("dev");
        assertThrows(IllegalStateException.class, () -> DatasourceSafetyPostProcessor.validateEnvironment(emptyDev));

        MockEnvironment primaryDev = new MockEnvironment();
        primaryDev.setActiveProfiles("dev");
        primaryDev.setProperty("spring.datasource.url",
                "jdbc:sqlserver://localhost:1433;databaseName=GamifiedLearningPlatform;encrypt=false;trustServerCertificate=true");
        assertThrows(IllegalStateException.class, () -> DatasourceSafetyPostProcessor.validateEnvironment(primaryDev));

        MockEnvironment primaryAliasDev = new MockEnvironment();
        primaryAliasDev.setActiveProfiles("dev");
        primaryAliasDev.setProperty("spring.datasource.url",
                "jdbc:sqlserver://localhost:1433;database=GamifiedLearningPlatform;encrypt=false;trustServerCertificate=true");
        assertThrows(IllegalStateException.class, () -> DatasourceSafetyPostProcessor.validateEnvironment(primaryAliasDev));

        MockEnvironment safeTestDb = new MockEnvironment();
        safeTestDb.setActiveProfiles("dev");
        safeTestDb.setProperty("spring.datasource.url",
                "jdbc:sqlserver://localhost:1433;databaseName=GamifiedLearningPlatform_P6_Test;integratedSecurity=true;encrypt=false;trustServerCertificate=true");
        assertDoesNotThrow(() -> DatasourceSafetyPostProcessor.validateEnvironment(safeTestDb));
    }

    @Test
    void propertiesAndStartScriptDoNotSilentlyFallbackToOriginalDatabase() throws Exception {
        String appProps = Files.readString(Path.of("src/main/resources/application.properties"));
        String devProps = Files.readString(Path.of("src/main/resources/application-dev.properties"));
        String startScript = Files.readString(Path.of("src/main/resources/tools/start_local_p6_test.ps1"));

        assertFalse(appProps.contains("databaseName=GamifiedLearningPlatform;"),
                "application.properties must not silently fallback to original DB");
        assertFalse(devProps.contains("databaseName=GamifiedLearningPlatform;"),
                "application-dev.properties must not silently fallback to original DB");
        assertTrue(startScript.contains("databaseName=GamifiedLearningPlatform_P6_Test"),
                "start_local_p6_test.ps1 must target GamifiedLearningPlatform_P6_Test");
    }
}
