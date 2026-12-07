package org.example.config;

import org.springframework.beans.BeansException;
import org.springframework.beans.factory.config.BeanFactoryPostProcessor;
import org.springframework.beans.factory.config.ConfigurableListableBeanFactory;
import org.springframework.context.EnvironmentAware;
import org.springframework.core.env.Environment;
import org.springframework.stereotype.Component;

import java.util.Arrays;
import java.util.regex.Pattern;

/**
 * Prevents non-prod profiles from accidentally opening a JDBC connection to the primary database
 * or starting up without an explicit SPRING_DATASOURCE_URL. Runs before DataSource initialization.
 */
@Component
public class DatasourceSafetyPostProcessor implements BeanFactoryPostProcessor, EnvironmentAware {

    private static final Pattern PRIMARY_DB_PATTERN = Pattern.compile(
            "(?i)(?:^|;)\\s*(?:databaseName|database)\\s*=\\s*GamifiedLearningPlatform\\s*(?:;|$)"
    );

    private Environment environment;

    @Override
    public void setEnvironment(Environment environment) {
        this.environment = environment;
    }

    @Override
    public void postProcessBeanFactory(ConfigurableListableBeanFactory beanFactory) throws BeansException {
        validateEnvironment(this.environment);
    }

    public static void validateEnvironment(Environment env) {
        if (env == null) {
            return;
        }
        boolean isProd = Arrays.stream(env.getActiveProfiles())
                .anyMatch(p -> "prod".equalsIgnoreCase(p != null ? p.trim() : ""));
        if (isProd) {
            return;
        }
        String url = env.getProperty("spring.datasource.url", "").trim();
        if (url.isEmpty()) {
            throw new IllegalStateException(
                    "Thieu cau hinh SPRING_DATASOURCE_URL an toan (khong tu dong ket noi DB goc). Hay chay qua start_local_p6_test.ps1 hoac dat SPRING_DATASOURCE_URL toi GamifiedLearningPlatform_P6_Test."
            );
        }
        boolean allowPrimary = Boolean.parseBoolean(env.getProperty("APP_ALLOW_PRIMARY_DB", "false"));
        if (!allowPrimary && PRIMARY_DB_PATTERN.matcher(url).find()) {
            throw new IllegalStateException(
                    "Chan ket noi toi database goc GamifiedLearningPlatform trong moi truong dev/test. Hay tro SPRING_DATASOURCE_URL ve GamifiedLearningPlatform_P6_Test."
            );
        }
    }
}
