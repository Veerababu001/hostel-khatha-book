package com.hostelkathabook.backend.database;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;

import static org.assertj.core.api.Assertions.assertThat;

/** Checks the real MySQL database. Only runs SELECT, and is skipped when DB_USERNAME is not set. */
@EnabledIfEnvironmentVariable(named = "DB_USERNAME", matches = ".+")
class MySqlDataIT {
    private static final String URL = System.getenv().getOrDefault("DB_URL",
            "jdbc:mysql://localhost:3306/hostel_katha_book_dev"
                    + "?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC");

    private long count(String sql) throws SQLException {
        try (Connection connection = DriverManager.getConnection(
                URL, System.getenv("DB_USERNAME"), System.getenv("DB_PASSWORD"));
             Statement statement = connection.createStatement();
             ResultSet result = statement.executeQuery("SELECT COUNT(*) FROM " + sql)) {
            result.next();
            return result.getLong(1);
        }
    }

    @Test
    void all14Migrations_areApplied() throws SQLException {
        assertThat(count("flyway_schema_history WHERE success = 0")).isZero();
        assertThat(count("flyway_schema_history WHERE success = 1 AND CAST(version AS UNSIGNED) BETWEEN 1 AND 14"))
                .isEqualTo(14);
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "hostels c LEFT JOIN owners p ON p.owner_id = c.owner_id WHERE p.owner_id IS NULL",
            "rooms c LEFT JOIN hostels p ON p.hostel_id = c.hostel_id WHERE p.hostel_id IS NULL",
            "beds c LEFT JOIN rooms p ON p.room_id = c.room_id WHERE p.room_id IS NULL",
            "admissions c LEFT JOIN beds p ON p.bed_id = c.bed_id WHERE p.bed_id IS NULL",
            "admissions c LEFT JOIN hostellers p ON p.hosteller_id = c.hosteller_id WHERE p.hosteller_id IS NULL",
            "payments c LEFT JOIN billing_cycles p ON p.billing_cycle_id = c.billing_cycle_id WHERE p.billing_cycle_id IS NULL",
            "billing_cycles WHERE amount_paid > amount",
            "admissions a JOIN beds b ON b.bed_id = a.bed_id WHERE a.admission_status = 'ACTIVE' AND b.bed_status = 'AVAILABLE'"
    })
    void noBrokenRecords(String brokenRecords) throws SQLException {
        assertThat(count(brokenRecords)).isZero();
    }
}