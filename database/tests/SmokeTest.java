
import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.ResultSet;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.List;
import java.util.regex.Pattern;

public class SmokeTest {

    private static final Pattern COMMENT_PATTERN =
        Pattern.compile("(?m)^\\s*--.*$");

    public static void main(String[] args) throws Exception {

        String dbUrl = System.getenv("HKB_DB_URL");
        String dbUser = System.getenv("HKB_DB_USER");
        String dbPassword = System.getenv("HKB_DB_PASSWORD");

        if (dbUrl == null || dbUser == null || dbPassword == null) {
            throw new IllegalStateException(
                "Database connection environment variables are missing."
            );
        }

        if (args.length != 1) {
            throw new IllegalArgumentException(
                "Usage: java SmokeTest <path-to-smoke_test.sql>"
            );
        }

        Path sqlFile = Path.of(args[0]);

        if (!Files.isRegularFile(sqlFile)) {
            throw new IllegalStateException(
                "Smoke test SQL file not found: " + sqlFile
            );
        }

        String content = Files.readString(sqlFile);

        // Remove full-line SQL comments.
        content = COMMENT_PATTERN.matcher(content).replaceAll("");

        // Split the SQL file into individual statements.
        String[] statements = content.split(";");

        List<String> orphanErrors = new ArrayList<>();
        int executedStatements = 0;

        Class.forName("com.mysql.cj.jdbc.Driver");

        System.out.println("Connecting to HKB database...");

        try (Connection connection =
                 DriverManager.getConnection(dbUrl, dbUser, dbPassword)) {

            System.out.println("Database connection successful.");

            try (Statement statement = connection.createStatement()) {

                for (String sql : statements) {

                    sql = sql.trim();

                    if (sql.isEmpty()) {
                        continue;
                    }

                    executedStatements++;

                    try (ResultSet rs = statement.executeQuery(sql)) {

                        int columns = rs.getMetaData().getColumnCount();

                        while (rs.next()) {

                            for (int i = 1; i <= columns; i++) {

                                String columnName =
                                    rs.getMetaData().getColumnLabel(i);

                                Object value = rs.getObject(i);

                                System.out.print(
                                    columnName + " = " + value + " | "
                                );

                                if (columnName.toLowerCase()
                                        .startsWith("orphan_")) {

                                    long count = rs.getLong(i);

                                    if (count > 0) {
                                        orphanErrors.add(
                                            columnName + ": " + count
                                        );
                                    }
                                }
                            }

                            System.out.println();
                        }
                    }
                }
            }
        }

        System.out.println("--------------------------------");
        System.out.println(
            "SQL statements executed: " + executedStatements
        );

        if (executedStatements != 5) {
            throw new IllegalStateException(
                "Expected 5 SQL statements, but executed "
                + executedStatements
            );
        }

        if (!orphanErrors.isEmpty()) {
            System.err.println("SMOKE TEST FAILED!");

            for (String error : orphanErrors) {
                System.err.println(error);
            }

            throw new IllegalStateException(
                "Orphan records detected in the database."
            );
        }

        System.out.println("SMOKE TEST PASSED.");
        System.out.println("All orphan checks returned zero.");
    }
}
