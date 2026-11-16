# Hosteller spreadsheet and photo import

## Spreadsheet format

Upload `.xlsx` or `.csv` files no larger than 5 MB. The first non-empty row must include `Full Name` and `Phone` columns. `Email` and `Room Number` are optional. The example file is available at `/templates/hosteller-import-template.csv` in the frontend.

The Hostellers page import creates hosteller profiles. It does not create an admission or assign a bed; those are selected through the existing admission flow.

During new-owner setup, imported room numbers are grouped. The owner supplies the number of floors, maps each room to a floor, and reviews the generated rooms, beds, hosteller profiles, and active admissions before saving.

## Register photo scanning

Photo text recognition runs locally in the backend with Tess4J and Tesseract. It does not send the photo to a paid AI service. The request is processed temporarily; the application saves only hosteller details that the owner confirms. OCR is intended for clear printed English text and can be inaccurate, especially for handwriting. Review every extracted name, phone number, and room number before saving.

On Windows, Tesseract's native runtime may require the Microsoft Visual C++ v14 Redistributable. If scanning reports that the OCR runtime is unavailable, install that runtime and restart the backend. Spreadsheet imports do not depend on the OCR runtime.

## Limits

- One file per preview, at most 5 MB.
- Up to 500 hostellers per import or initial setup.
- Accepted spreadsheet extensions: `.xlsx` and `.csv`.
- Accepted image extensions: `.png`, `.jpg`, and `.jpeg`.
- Scanned photos are not saved as uploaded files.
