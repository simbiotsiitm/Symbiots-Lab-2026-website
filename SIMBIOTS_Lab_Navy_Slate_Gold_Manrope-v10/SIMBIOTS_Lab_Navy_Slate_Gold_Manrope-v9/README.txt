CONTACT FORM: Redirects to mailto:bsvp@iitm.ac.in with pre-filled subject and message
FONT: Manrope Across Entire Website (Matches IIT MADRAS Header Font)
THEME: Custom Navy, Slate & Warm Gold (#20234D Hero | #424B83 Nav | #7488B9 Buttons | #D1B77E Highlights | #E9E8E1 Sections | #F8F8F5 Background | #30313A Typography)
=================================================================

THEME: Brutalist Concrete & Cobalt (Background: #D6D8D5 | Accent: #0038FF)
=================================================================

SIMBIOTS LAB MULTI-PAGE WEBSITE

HOW TO RUN
1. Extract this ZIP file.
2. Open the extracted iitm_research_website folder in Visual Studio Code.
3. Open index.html.
4. Start Live Server (right-click index.html and choose Open with Live Server).

LATEST CHANGES
- Laboratory Overview now contains seven images in an automatic, continuous horizontal loop.
- The strip pauses when hovered or focused and respects reduced-motion settings.
- Footer is consistent across the pages and includes the lab description and published contact details.
- Footer navigation links point to the corresponding local pages; Apply Now opens the IIT Madras research portal.
- Research Highlights arrows are positioned on the left and right sides of the carousel.

NOTE
The six laboratory photographs are linked from the SIMBIOTS Lab website. The seventh image is an illustrative research photograph. Confirm image permissions before public deployment.
The lab contact details shown are from the SIMBIOTS Lab website: Fluid Mechanics Laboratory, IIT Madras, Chennai 600036; 044-2257-4068 / 044-2257-5060; bsvp@iitm.ac.in.


CONTENT FROM THE GOOGLE SHEET
The site reads its content from a Google Sheet (assets/sheet-loader.js). Editors only change the sheet.

ONE-TIME SETUP
1. Put the content workbook in Google Drive and open it as a Google Sheet.
2. Share > General access > "Anyone with the link" > Viewer.
3. Copy the Sheet ID (the long code between /d/ and /edit in the address bar).
4. Open assets/sheet-loader.js and paste it in place of PASTE_YOUR_GOOGLE_SHEET_ID_HERE on the SHEET_ID line.
5. Commit/upload to GitHub. Done - later changes need no code.

HOW IT BEHAVES
- Pages keep the content written in the HTML as a fallback. If the ID is missing, the sheet can't be reached, or a tab/header was renamed, that part of the page just shows the built-in content (details appear in the browser console).
- Tab names and header names in the sheet must stay exactly as they are; the site finds data by them.
- Google can take a few minutes to serve a fresh edit, and browsers may cache briefly.
- Keep the "Year" and "Order" columns as plain numbers (Publications, Events), and "Year / Period" in Timeline as plain text.
- Menu items, page layout and the footer links are NOT in the sheet.


RECENT REQUESTED CONTENT FIELDS
- Professor tab: add a row with Field = "Google Scholar URL" and Value = the professor's Scholar profile URL to change the About-page link. The supplied profile URL is used as the built-in fallback.
- People tab: use Status = "Collaborator" for collaborators. Add their name, optional role, optional Photo URL, and Website URL. Their entire card links to the supplied website. Existing Status values for current people and alumni continue to work.
- Publications tab: add an optional "Image URL" column and put an image URL in each publication row to show a thumbnail beside that publication. Leave it blank for publications without an image.


ALUMNI-ONLY EXTENDED FIELDS
In the People tab, add these exact optional column headers to Row 1:
thesis_title | current_coordinates | co_guide | profile_link | workplace_logo | scholar_link
Fill them only for alumni rows (Status = Alumni). Blank cells are omitted from the alumni card.
- thesis_title: thesis/dissertation title
- current_coordinates: current role, institution, or location
- co_guide: co-guide/co-advisor name
- profile_link: full https:// URL for personal/professional profile
- workplace_logo: full https:// image URL or a relative local image path
- scholar_link: full https:// Google Scholar profile URL
These fields render only in the Alumni section. Team and Collaborators rendering is unchanged.
