# Receipt Renamer - Project TODO

## Core Features
- [x] Backend: Parse Excel file and extract largest "Expenses-##" sheet
- [x] Backend: Extract Column K values from Excel sheet
- [x] Backend: Process uploaded images and create file mapping
- [x] Backend: Handle file renaming with filesystem-safe character conversion
- [x] Backend: Generate ZIP archive of renamed files
- [x] Backend: Validate file counts and handle mismatches
- [x] Frontend: Create elegant upload interface for Excel and images
- [x] Frontend: Display file mapping preview (original → new names)
- [x] Frontend: Show processing status and error handling
- [x] Frontend: Implement ZIP download functionality
- [x] Frontend: Add edge case messaging (mismatched counts, duplicates, missing data)

## Design & UX
- [x] Design elegant, streamlined interface layout
- [x] Implement responsive design for mobile and desktop
- [x] Add visual feedback for upload progress
- [x] Create clear preview of file mappings
- [x] Add helpful error messages and warnings

## Testing & Refinement
- [x] Test with sample Excel files and images
- [x] Verify correct sheet detection (largest "Expenses-##")
- [x] Test file renaming with special characters
- [x] Test duplicate name handling
- [x] Test ZIP download functionality
- [x] Verify edge cases (empty Column K, mismatched counts)

## Deployment
- [ ] Save checkpoint with completed features
- [ ] Verify all functionality works end-to-end

## Bug Fixes
- [x] Fix API error returning HTML instead of JSON when processing files
- [x] Verify xlsx and archiver packages are properly imported in backend
- [x] Fix Buffer/Uint8Array validation and payload size limits

## Current Issues
- [x] Add comprehensive logging to backend for debugging
- [x] Create logging display component on frontend
- [x] Fix Column K extraction to handle all data types including ".pdf" values
- [x] Verify sheet detection works correctly with multi-digit numbers (e.g., Expenses-13)

## Recent Fixes
- [x] Fix Column K extraction to handle complex Excel structures (data starting at row 26, mixed tables)
- [x] Read raw cell values instead of using sheet_to_json for better compatibility

## Latest Fixes
- [x] Fix tRPC response type schema to include logs array
- [x] Add proper Zod output schemas for processFiles and generateZip procedures


## New Features to Implement
- [x] Add database schema for batch history (batches table with metadata)
- [x] Implement backend procedure to detect available columns in Excel
- [ ] Implement backend procedure to save batch history
- [ ] Implement backend procedure to retrieve batch history
- [x] Create column selection UI after Excel upload
- [x] Add manual mapping editor component with inline editing
- [x] Add image preview thumbnails in the mapping editor
- [ ] Implement batch history display and re-download functionality
- [x] Test all three new features (column selection, manual editor, image previews)
