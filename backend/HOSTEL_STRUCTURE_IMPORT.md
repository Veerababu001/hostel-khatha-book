# Hostel structure spreadsheet and photo import

The **My Hostels** import flow previews a room schedule and lets the owner correct the extracted fields before creating the hostel. It creates the hostel, floors, rooms, and beds; it does not create hostellers or admissions.

## Files and limits

- Spreadsheet: `.xlsx` or `.csv`.
- Photo: `.png`, `.jpg`, or `.jpeg`; the file must show a clear room register or schedule.
- Maximum upload size: 5 MB. Photos are limited to 16 megapixels. A preview can contain up to 500 rooms.
- The uploaded file is read for preview and is not stored.

## Spreadsheet columns

Download `frontend/public/templates/hostel-layout-template.csv` for an example. Each room has one row. Required headers are `Floor Number`, `Floor Name`, `Room Number`, `Room Type`, and `Beds`. Optional headers are `Monthly Room Expense`, `Hostel Name`, `Location`, `Address`, `City`, and `Monthly Food Expense`. Hostel-level values are read from the first room row, so repeat them on every row when using the template.

Separate bed numbers with `|`, commas, or semicolons. Room types include `SINGLE`, `DOUBLE`, `DORMITORY`, `MIXED`, `FEMALE`, `MALE`, and `OTHER`; common text aliases are normalized during preview.

## Photo format and review

Photo recognition uses Tess4J/Tesseract with English text. Put hostel details on labeled lines such as `Hostel Name: Maple House` and `Location: Koramangala, Bengaluru`, followed by a table with the required headers. For best results, use a flat, well-lit image with readable printed text; handwriting and skewed or blurry images can be misread. Review and correct the preview before saving.

The authenticated preview endpoint is `POST /api/v1/hostels/import/preview` with multipart field `file`. After confirmation, the frontend sends the reviewed structure to `POST /api/v1/onboarding/initial-setup`; the backend creates the rows transactionally.
