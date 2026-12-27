package com.fooddelivery.config;

import javax.sql.DataSource;

import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.io.ClassPathResource;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.init.DatabasePopulatorUtils;
import org.springframework.jdbc.datasource.init.ResourceDatabasePopulator;
import org.springframework.stereotype.Component;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

@Component
public class RestaurantDataInitializer implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(RestaurantDataInitializer.class);

    private final JdbcTemplate jdbcTemplate;
    private final DataSource dataSource;
    private final TransactionTemplate transactionTemplate;

    public RestaurantDataInitializer(JdbcTemplate jdbcTemplate, DataSource dataSource,
                                     PlatformTransactionManager transactionManager) {
        this.jdbcTemplate = jdbcTemplate;
        this.dataSource = dataSource;
        this.transactionTemplate = new TransactionTemplate(transactionManager);
    }

    @Override
    public void run(ApplicationArguments args) {
        transactionTemplate.executeWithoutResult(status -> {
            Long restaurantCount = jdbcTemplate.queryForObject(
                    "SELECT COUNT(*) FROM restaurants", Long.class);
            if (restaurantCount == null) {
                throw new IllegalStateException("Could not determine whether restaurant data needs seeding.");
            }
            if (restaurantCount == 0) {
                ResourceDatabasePopulator populator =
                        new ResourceDatabasePopulator(new ClassPathResource("data.sql"));
                DatabasePopulatorUtils.execute(populator, dataSource);
                log.info("Seeded demo restaurant, menu, and dish data");
            }
        });
    }
}
