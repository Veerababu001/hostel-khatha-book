-- Local development chart data for every existing hostel.
-- Idempotent: existing historical turnover is preserved; expenses are added once per date.
-- Never run against staging or production.

USE hostel_katha_book_dev;
SET @sample_owner_email = 'demo.owner.1417bdec@example.com';

INSERT IGNORE INTO historical_turnovers (hostel_id, turnover_year, amount)
SELECT h.hostel_id, sample_year.turnover_year, sample_year.amount
FROM hostels h
JOIN owners o ON o.owner_id = h.owner_id AND o.email = @sample_owner_email
CROSS JOIN (
    SELECT 2021 AS turnover_year, 720000.00 AS amount
    UNION ALL SELECT 2022, 840000.00
    UNION ALL SELECT 2023, 960000.00
    UNION ALL SELECT 2024, 1080000.00
    UNION ALL SELECT 2025, 1200000.00
) AS sample_year;

INSERT INTO expenses (hostel_id, category, description, amount, expense_date)
SELECT h.hostel_id, sample_expense.category, sample_expense.description,
       sample_expense.amount, DATE_SUB(CURRENT_DATE, INTERVAL sample_expense.days_ago DAY)
FROM hostels h
JOIN owners o ON o.owner_id = h.owner_id AND o.email = @sample_owner_email
CROSS JOIN (
    SELECT 'Utilities' AS category, 'Development sample: electricity top-up' AS description,
           2400.00 AS amount, 1 AS days_ago
    UNION ALL SELECT 'Maintenance', 'Development sample: plumbing service', 3900.00, 4
    UNION ALL SELECT 'Housekeeping', 'Development sample: cleaning supplies', 1650.00, 7
    UNION ALL SELECT 'Internet', 'Development sample: broadband service', 1800.00, 10
) AS sample_expense
WHERE NOT EXISTS (
    SELECT 1 FROM expenses existing
    WHERE existing.hostel_id = h.hostel_id
      AND existing.description = sample_expense.description
      AND existing.expense_date = DATE_SUB(CURRENT_DATE, INTERVAL sample_expense.days_ago DAY)
);

SELECT CONCAT('sample_turnover_years=', COUNT(*)) AS sample_turnover_years
FROM historical_turnovers t
JOIN hostels h ON h.hostel_id = t.hostel_id
JOIN owners o ON o.owner_id = h.owner_id
WHERE o.email = @sample_owner_email AND turnover_year BETWEEN 2021 AND 2025;
SELECT CONCAT('sample_recent_expenses=', COUNT(*)) AS sample_recent_expenses
FROM expenses e
JOIN hostels h ON h.hostel_id = e.hostel_id
JOIN owners o ON o.owner_id = h.owner_id
WHERE o.email = @sample_owner_email AND description LIKE 'Development sample:%'
  AND expense_date BETWEEN DATE_SUB(CURRENT_DATE, INTERVAL 30 DAY) AND CURRENT_DATE;
