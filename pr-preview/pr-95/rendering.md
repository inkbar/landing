# How Inkbar draws PDFs, compared

> For agents: the full Inkbar documentation index is at https://inkbar.dev/pr-preview/pr-95/llms.txt. Every docs page is also available as Markdown: replace the trailing slash with `.md`, so https://inkbar.dev/pr-preview/pr-95/docs/quickstart/ becomes https://inkbar.dev/pr-preview/pr-95/docs/quickstart.md.

Inkbar draws PDF pages with its own build of PDFium, compiled to WebAssembly. Five renderers drew the first three pages of every file in two sets: Inkbar, PDF.js, Poppler, Ghostscript and Quartz. A pixel check then compared each pair of drawings of a page. It allows for anti-aliasing and for thin lines drawn at another weight, and two drawings agree when it finds no difference. The counts treat no renderer as the reference: they show which renderers draw a page alike, and say nothing about which drawing is right.

## The count

A page counts when the file carries every font it uses and an appearance for every annotation, and all five renderers drew it. On a counted page, a renderer agrees with most when its drawing agrees with at least three of the other four. It stands alone when its drawing agrees with none of the others and those four all agree with each other.

### Outside files

135 files from GovDocs1, a public collection of documents from United States government web sites: 356 pages drawn, 85 of them counted. A fixed rule picked the files from PDF files on federal sites, in three passes, and 1 file was added by hand and is marked where shown. 228 files were left out for what the documents contain and who wrote them.

Of the first pass's 121 files, 69 were left out after all five renderers had drawn them, and those files included pages where a renderer other than Inkbar stood alone and pages where Inkbar differed. 21 of them were left out after a look at their drawings; they held 17 counted pages, and Inkbar differed on 7 of those. The files of the second and third passes were read, with Poppler's drawings of their pages, before any other renderer drew them or any comparison was made: 79 of the second pass's 120 and 80 of the third pass's 121 were left out then. On those passes' files kept, Inkbar agrees with most on 43 of their 53 counted pages.

The rule, every reason a file was left out, the figures for each read-through and the list of sources are under "How the outside files were chosen" below.

**85 counted pages**

| Renderer | Agrees with most | Stands alone |
| -------- | ---------------- | ------------ |
| Inkbar | 71 of 85 | 1 |
| PDF.js | 71 of 85 | 0 |
| Poppler | 71 of 85 | 0 |
| Ghostscript | 73 of 85 | 0 |
| Quartz | 71 of 85 | 0 |

On 12 of the 85 counted pages no renderer agrees with three of the others. None of the counted pages is blank.

Every renderer drew every page.

Left out of the counts: 203 pages where the file names a standard font without carrying it and 68 pages where the file names another font without carrying it.

### Inkbar's test files

The 207 files Inkbar's own tests open: 254 pages drawn, 45 of them counted. Some come from PDFium's own regression tests: Inkbar is built on PDFium, so PDFium's developers made those files to test the code Inkbar runs, and 44 of the 45 counted pages, on 35 of the 36 files with a counted page, come from them. Inkbar's own tools generate the rest, to test Inkbar. The check's limits were first set on these files, comparing two renderers. Many are small files written to exercise one feature of the format, so they are harder than ordinary documents. An earlier run with Inkbar 0.20.0 found Inkbar standing alone on one of these pages; that fault was fixed in 0.21.0 before this run.

**45 counted pages**

| Renderer | Agrees with most | Stands alone |
| -------- | ---------------- | ------------ |
| Inkbar | 30 of 45 | 0 |
| PDF.js | 28 of 45 | 2 |
| Poppler | 28 of 45 | 1 |
| Ghostscript | 27 of 45 | 3 |
| Quartz | 28 of 45 | 2 |

On 15 of the 45 counted pages no renderer agrees with three of the others. None of the counted pages is blank.

Every renderer drew every page.

Left out of the counts: 151 pages where the file names a standard font without carrying it, 6 pages where the file names another font without carrying it and 52 pages where an annotation in the file has no appearance of its own.

## Where Inkbar differs

Every counted page, in either set, where Inkbar's drawing agrees with fewer than three of the other four: 29 pages. On 27 of the 29 there is no majority: no renderer agrees with three of the others. Inkbar stands alone on one of them: GovDocs1 file 002867, page 2, shown as “Fact sheet with a dotted column rule”. Inkbar's drawing agrees with none of the others on 5 of them (2 in the outside files and 3 in the test files). It stands alone where the other four all agree with each other, on 1 of those 5.

A file can give colours in CMYK, the four inks of a printing press. There is no single conversion from CMYK to screen colours, and each renderer uses its own, so a CMYK page can differ between renderers that all follow the file.

The page shows the five drawings of each, and a picture of where Inkbar and one other differ.

### Outside files

14 pages. No renderer agrees with three of the others on 12 of them. Inkbar stands alone on 1 of them.

- **Worksheet with a blue gradient header**, GovDocs1 file 000162, page 1. Source: http://oceanservice.noaa.gov/education/kits/estuaries/lessons/estuary_subrev.pdf. No majority. The blue header bar and the waves along the foot are colour gradients, and each renderer draws its own shade of blue; Poppler and Ghostscript are the only two that agree. Drawings that agree with Inkbar's: none.
- **Leaflet printed over a full-page photograph**, GovDocs1 file 000355, page 1. Source: http://www.ssa.gov/medicareoutreach2/Pursepill-RU.pdf. No majority. The photograph fills the page: PDF.js, Ghostscript and Quartz draw the last column of pixels along its right-hand edge darker than Inkbar and Poppler do, a line one pixel wide at the size the check compared and too thin to show in these reduced pictures. Drawings that agree with Inkbar's: Poppler. The difference picture is 612 px wide, and its marks are faint there: https://inkbar.dev/pr-preview/pr-95/_astro/000355-1-inkbar-diff.19lNdprV.webp
- **Fact sheet with a purple side panel**, GovDocs1 file 001039, page 1. Source: http://www.pueblo.gsa.gov/cic_text/health/genericdrugs/generics.pdf. No majority. Inkbar and Ghostscript draw the purple of the side panel and the header the same, and PDF.js, Poppler and Quartz each draw a different shade of purple. Drawings that agree with Inkbar's: Ghostscript.
- **Fact sheet with a purple side panel, page 2**, GovDocs1 file 001039, page 2. Source: http://www.pueblo.gsa.gov/cic_text/health/genericdrugs/generics.pdf. No majority. Inkbar and Ghostscript draw the purple of the header the same, and PDF.js, Poppler and Quartz each draw a different shade of purple. Drawings that agree with Inkbar's: Ghostscript.
- **Statistics report with a small seal**, GovDocs1 file 001957, page 1. Source: http://www.ojp.usdoj.gov/bjs/pub/pdf/fuo.pdf. No majority. Inkbar and Poppler draw the small seal in the top corner as coarse black and white dots, Ghostscript smooths it and keeps it dark, and PDF.js and Quartz smooth it into a paler grey. Drawings that agree with Inkbar's: Poppler and Ghostscript.
- **Leaflet with a green panel**, GovDocs1 file 001989, page 1. Source: http://www.state.gov/documents/organization/105827.pdf. Inkbar, PDF.js and Ghostscript draw the page alike, and Ghostscript's drawing also agrees with Poppler's, which draws the green panel a little yellower; Quartz draws the panel a little darker. Drawings that agree with Inkbar's: PDF.js and Ghostscript.
- **Leaflet with green icons**, GovDocs1 file 001989, page 2. Source: http://www.state.gov/documents/organization/105827.pdf. No majority. Inkbar, PDF.js and Ghostscript draw the small green icons alike, Poppler draws them a yellower green, and Quartz a little darker. Drawings that agree with Inkbar's: PDF.js and Ghostscript.
- **Question and answer sheet with a yellow column**, GovDocs1 file 002853, page 1. Source: http://www.cdc.gov/vaccines/events/niiw/2008/downloads/f_provider-qa-color-sp.pdf. No majority. The yellow column is a CMYK colour: Inkbar, Poppler and Ghostscript convert it to the same strong yellow, and PDF.js and Quartz to paler ones. Drawings that agree with Inkbar's: Poppler and Ghostscript.
- **Booklet cover with an illustration**, GovDocs1 file 002857, page 1. Source: http://www.fda.gov/opacom/lowlit/sdiabetes_brochure.pdf. No majority. Inkbar and Ghostscript draw the illustration and the yellow-to-purple background in the same colours, and PDF.js, Poppler and Quartz each in different shades. Drawings that agree with Inkbar's: Ghostscript.
- **Booklet page with an illustration**, GovDocs1 file 002857, page 2. Source: http://www.fda.gov/opacom/lowlit/sdiabetes_brochure.pdf. No majority. Inkbar and Ghostscript draw the illustration's blue shirt the same light blue, and PDF.js, Poppler and Quartz each a different shade of blue. Drawings that agree with Inkbar's: Ghostscript.
- **Fact sheet with a black header bar**, GovDocs1 file 002865, page 1. Source: http://www.nida.nih.gov/PDF/InfoFacts/Driving-Sp.pdf. No majority. The header bar is a CMYK rich black: Inkbar, Poppler and Ghostscript convert it to the same near black, PDF.js to a bluer black, and Quartz to a darker black. Drawings that agree with Inkbar's: Poppler and Ghostscript.
- **Fact sheet with a black header bar, page 2**, GovDocs1 file 002865, page 2. Source: http://www.nida.nih.gov/PDF/InfoFacts/Driving-Sp.pdf. No majority. The header bar is a CMYK rich black: Inkbar, Poppler and Ghostscript convert it to the same near black, PDF.js to a bluer black, and Quartz to a darker black. Drawings that agree with Inkbar's: Poppler and Ghostscript.
- **Fact sheet with a black header bar, page 3**, GovDocs1 file 002865, page 3. Source: http://www.nida.nih.gov/PDF/InfoFacts/Driving-Sp.pdf. No majority. The header bar is a CMYK rich black: Inkbar, Poppler and Ghostscript convert it to the same near black, PDF.js to a bluer black, and Quartz to a darker black. Drawings that agree with Inkbar's: Poppler and Ghostscript.
- **Fact sheet with a dotted column rule**, GovDocs1 file 002867, page 2. Source: http://ndep.nih.gov/diabetes/pubs/KidsTips_What_Spanish.pdf. Inkbar stands alone. The dotted rule between the columns is a row of round dots, drawn as dashes of no length. Inkbar's PDFium draws each one as a dash 0.1 units long and keeps the gap after it, so its dots sit 1.7% further apart and fall out of line with the other four's further down the page. The other four agree with each other. Drawings that agree with Inkbar's: none.

### Inkbar's test files

15 pages. No renderer agrees with three of the others on all of them.

- **Pattern fill under a soft mask**, test file corpus-bug-1258968, page 1. Source: PDFium's test corpus (BSD 3-Clause licence). No majority. A path filled with a pattern and stroked: Inkbar and PDF.js stroke the outline and leave the inside pale, and Poppler, Ghostscript and Quartz fill the shape solid black. Drawings that agree with Inkbar's: PDF.js.
- **Dashed hairlines and a red square**, test file corpus-bug-1399, page 1. Source: PDFium's test corpus (BSD 3-Clause licence). No majority. Inkbar, PDF.js and Ghostscript draw the dashed lines and the red square alike, Poppler draws the lines heavier, and Quartz draws the square's outline black. Drawings that agree with Inkbar's: PDF.js and Ghostscript.
- **One image drawn with three filters**, test file corpus-bug-1469, page 1. Source: PDFium's test corpus (BSD 3-Clause licence). No majority. Inkbar, PDF.js and Ghostscript draw the three images alike, Poppler draws the third as noise, and Quartz leaves out the red blocks. Drawings that agree with Inkbar's: PDF.js and Ghostscript.
- **Arrows on a damaged page**, test file corpus-bug-1883, page 1. Source: PDFium's test corpus (BSD 3-Clause licence). No majority. A file that needs repair before it opens: Inkbar, PDF.js and Poppler draw two red arrows, Quartz draws them black, and Ghostscript draws nothing. Drawings that agree with Inkbar's: PDF.js and Poppler.
- **Arrows on a damaged page turned 90 degrees**, test file corpus-bug-1883, page 2. Source: PDFium's test corpus (BSD 3-Clause licence). No majority. Inkbar and Poppler draw a right and a down arrow in red, PDF.js two down arrows in red, Quartz two down arrows in black, and Ghostscript nothing. Drawings that agree with Inkbar's: Poppler.
- **Arrows on a damaged page turned 180 degrees**, test file corpus-bug-1883, page 3. Source: PDFium's test corpus (BSD 3-Clause licence). No majority. Inkbar and Poppler draw a left and a right arrow in red, PDF.js two left arrows in red, Quartz two left arrows in black, and Ghostscript nothing. Drawings that agree with Inkbar's: Poppler.
- **Fill in an ICC colour space**, test file corpus-bug-42270471, page 1. Source: PDFium's test corpus (BSD 3-Clause licence). No majority. Inkbar and Ghostscript draw the square the same dark red, PDF.js draws it darker, and Poppler and Quartz leave it out. Drawings that agree with Inkbar's: Ghostscript.
- **CMYK image with the Multiply blend mode**, test file corpus-bug-557320961, page 1. Source: PDFium's test corpus (BSD 3-Clause licence). No majority. Inkbar, Poppler and Ghostscript convert the four CMYK squares to the same colours, PDF.js draws them lighter, and Quartz smooths the small image into gradients. Drawings that agree with Inkbar's: Poppler and Ghostscript.
- **JPEG 2000 test chart**, test file corpus-jpxdecode, page 1. Source: PDFium's test corpus (BSD 3-Clause licence). No majority. No two renderers agree on the right-hand images: Inkbar draws a pale square over each, Ghostscript a darker one, PDF.js leaves one out and draws another black, Poppler scrambles their colours, and Quartz blurs them. Drawings that agree with Inkbar's: none.
- **Images with a soft mask and a matte colour**, test file corpus-matte, page 1. Source: PDFium's test corpus (BSD 3-Clause licence). No majority. Inkbar and Poppler draw the upper images in brownish greys, PDF.js and Ghostscript draw them pink, and Quartz leaves them out. Drawings that agree with Inkbar's: Poppler.
- **Squares filled with a CMYK pattern**, test file corpus-pattern-fill, page 1. Source: PDFium's test corpus (BSD 3-Clause licence). No majority. Inkbar, Poppler and Ghostscript draw the four squares the same red, PDF.js draws an orange red, and Quartz draws them black. Drawings that agree with Inkbar's: Poppler and Ghostscript.
- **Every kind of shading**, test file corpus-shade, page 1. Source: PDFium's test corpus (BSD 3-Clause licence). No majority. No two renderers agree: Inkbar is closest to PDF.js and shades some mesh patches in other colours, Poppler and Ghostscript turn some patches orange, white or black, and Quartz leaves part of the mesh out and draws noise in another part. Drawings that agree with Inkbar's: none.
- **Patch mesh shadings**, test file corpus-shade-tensor, page 1. Source: PDFium's test corpus (BSD 3-Clause licence). No majority. No two renderers agree: Inkbar and Poppler draw the same shapes with different edge pixels, PDF.js and Ghostscript draw two small shapes as diamonds, and Quartz draws them another way again. Drawings that agree with Inkbar's: none.
- **Soft mask with the Screen blend mode**, test file corpus-smask-blend, page 1. Source: PDFium's test corpus (BSD 3-Clause licence). No majority. Inkbar and Poppler draw a grey bar, PDF.js draws a grey and a black square, and Ghostscript and Quartz draw nothing. Drawings that agree with Inkbar's: Poppler.
- **Images under a transfer function**, test file corpus-transfer-function, page 2. Source: PDFium's test corpus (BSD 3-Clause licence). No majority. Inkbar, PDF.js and Ghostscript draw the same panels, Poppler lightens one panel and shows a letter the others hide, and Quartz draws other colours throughout. Drawings that agree with Inkbar's: PDF.js and Ghostscript.

## Hard cases

These pages were chosen by hand to show features that are hard to draw. Inkbar is in the majority on every one of them, so they say nothing about how often it is. A page outside the counted group says why.

- **Blend modes at partial opacity**, test file corpus-alpha-composite, page 1. Source: PDFium's test corpus (BSD 3-Clause licence). Overlapping fills with the Screen and Normal blend modes at partial opacity; all five renderers agree.
- **Image with a soft mask and an even-odd clip**, test file corpus-bug-1845, page 1. Source: PDFium's test corpus (BSD 3-Clause licence). Images, one with its own soft mask, under an even-odd clip; all five renderers agree.
- **Tiling pattern of triangles**, test file redact-drawing-pattern, page 1. Source: generated for Inkbar's tests. Not counted: the file names a standard font without carrying it. A square filled with a coloured tiling pattern of small triangles, beside a plain square and a line of text; all five renderers agree.
- **Radial shading**, test file corpus-radial-shading-point-at-center, page 1. Source: PDFium's test corpus (BSD 3-Clause licence). A radial shading whose inner circle is a point at the centre of the outer one; all five renderers agree.
- **Gradient used to fill and to stroke**, test file corpus-gradient-pattern-stroke-order, page 1. Source: PDFium's test corpus (BSD 3-Clause licence). An axial shading pattern used to fill and to stroke the same shapes; all five renderers agree.
- **Soft mask drawn from a transparency group**, test file redact-mask-group-past-mark, page 1. Source: generated for Inkbar's tests. Not counted: the file names a standard font without carrying it. A blue band painted through a soft mask whose transparency group draws a placeholder word; all five renderers agree.
- **Page turned 90 degrees**, test file corpus-rectangles-multi-pages, page 2. Source: PDFium's test corpus (BSD 3-Clause licence). A page with /Rotate 90, drawn at its own rotation; all five renderers agree.
- **Scanned technical report cover**, GovDocs1 file 002188, page 1. Source: http://ntrs.nasa.gov/archive/nasa/casi.ntrs.nasa.gov/19930082840_1993082840.pdf. Not counted: the file names another font without carrying it. A scanned cover page with stamps and a library label; Inkbar agrees with each of the other four, and Poppler and Quartz differ a little from each other.
- **Chinese text in embedded fonts**, GovDocs1 file 001955, page 2. Source: http://catdir.loc.gov/catdir/pinyin/romx111.pdf. Added by hand. Not counted: the file names a standard font without carrying it. A cataloguing guide with Chinese characters in embedded CID fonts; all five renderers agree.
- **Vertical Japanese text**, test file text-vertical, page 1. Source: generated for Inkbar's tests. Not counted: the file names a standard font without carrying it. A column of Japanese written top to bottom in an embedded font; Inkbar, PDF.js, Ghostscript and Quartz agree, and Poppler leaves the column out. Drawings that agree with Inkbar's: PDF.js, Ghostscript and Quartz.
- **JPEG 2000 image**, test file corpus-bug-1396264, page 1. Source: PDFium's test corpus (BSD 3-Clause licence). A JPEG 2000 image; Inkbar, Poppler, Ghostscript and Quartz agree, and PDF.js draws it as stripes. Drawings that agree with Inkbar's: Poppler, Ghostscript and Quartz.
- **Image with a soft mask drawn from a form**, test file corpus-bug-1976, page 1. Source: PDFium's test corpus (BSD 3-Clause licence). An image with its own soft mask, drawn from a form; Inkbar, PDF.js, Ghostscript and Quartz agree, and Poppler draws a flat olive square. Drawings that agree with Inkbar's: PDF.js, Ghostscript and Quartz.

## Fonts and appearances the file leaves out

Some files leave part of the drawing to the renderer. A file can name a font without carrying it, either one of the standard fonts such as Helvetica or Times, or another font. Each renderer then sets the text in its own substitute. An annotation can come without an appearance of its own, and each renderer then draws it its own way, or leaves it out. Drawings of such pages differ for reasons outside the drawing code, so the counts leave them out. The table counts them by group:

| Pages drawn, by what the file carries | Outside files | Inkbar's test files |
| ----- | --- | --- |
| Everything is in the file (counted) | 85 | 45 |
| A standard font is not in the file | 203 | 151 |
| Another font is not in the file | 68 | 6 |
| An annotation has no appearance | 0 | 52 |

Examples:

- **Arial named but not embedded**, test file unembedded-arial, page 1. Source: generated for Inkbar's tests. Not counted: the file names a standard font without carrying it. The file names Arial without including it, so each renderer sets the line in a copy of its own: the check finds Inkbar's, PDF.js's and Ghostscript's drawings the same, Ghostscript's the same as Quartz's, and Poppler's different from all four. Drawings that agree with Inkbar's: PDF.js and Ghostscript.
- **Chart in a labour statistics journal**, GovDocs1 file 003836, page 3. Source: http://www.bls.gov/opub/mlr/2001/04/art1full.pdf. Not counted: the file names another font without carrying it. The chart title's font is not in the file, so each renderer sets the title in a substitute of its own choosing; the check finds only PDF.js's and Ghostscript's drawings the same. Drawings that agree with Inkbar's: none.
- **Annotations with no appearance**, test file annotated-shapes, page 1. Source: generated for Inkbar's tests. Not counted: an annotation in the file has no appearance of its own. The annotations carry no drawing of their own, so each renderer draws them its own way: PDF.js leaves out the text box's border and part of the triangle, Quartz leaves out the triangle, and only Inkbar draws the ink line as a smooth curve. Drawings that agree with Inkbar's: none.

## How this was measured

| Renderer | Version |
| -------- | ------- |
| Inkbar | 0.21.0 (PDFium v8165.15) |
| PDF.js | 6.4.299 |
| Poppler | 26.08.0 |
| Ghostscript | 10.07.1 |
| Quartz | PDFKit on macOS 27.2.1 |

Inkbar, PDF.js, Poppler and Ghostscript ran on Fedora 45, x86_64, Inkbar and PDF.js in headless Chromium, and Quartz ran on macOS 27.2.1, Apple Silicon. Quartz is how macOS draws PDFs in Preview, through PDFKit, which draws some annotations with its own look in place of the one the file stores. Results dated 9 December 2026.

Every page was drawn at 2 pixels per point, on white, at the page's own rotation, with annotations and form fields as each renderer draws them by default. The drawings on this page are reduced. Select one to open it at up to 612 pixels wide, half the size the check compared for a US Letter page, and less for a larger page.

### How the outside files were chosen

The rule takes the PDF files on federal sites that are under a size limit, not encrypted and carry no copyright notice, and picks among them at even intervals by name. It ran three times, each time from a different starting point, and picked 121, 120 and 121 files. To these, 1 file was added by hand, for a feature the rule's picks lacked.

Files were left out when they are not works of the federal government or their authorship was unclear, when they name private individuals, when they name members of staff, most with direct contact details, when they show photographs of people, when they carry third-party material or a restrictive marking, and when they could not be confirmed fit to publish.

Federal Register notices whose only finding was the official contact block every notice carries were kept, because the agency prints that contact for the public to use.

Before any file was left out, Inkbar 0.20.0 agreed with most on 78 of the first pass's 90 counted pages. The read-through of the text left out 41 counted pages, and Inkbar agreed with most on 40 of them. The look at the drawings left out 17 more, and Inkbar differed on 7 of them, 7 of the 11 pages where it differed before that look. On the 32 that remain it agrees with most on 28, with Inkbar 0.20.0 and with the version measured here. The tool's list of sources, below, gives the reason for each file left out, and how a renderer drew a file was not one of them.

The tool's SOURCES.md names every file in the set and every file left out, with the reason: https://github.com/inkbar/inkbar/blob/main/comparison/SOURCES.md.

### The check

- Both drawings are blurred over 4 pixels, so anti-aliasing washes out. Pixels that still differ by more than 48 of 255 on a channel must be few, and must not crowd into one small area.
- Without the blur, a straight run of pixels with nothing like them nearby in the other drawing may be at most 30 points long. This catches a missing rule.
- Where both drawings are one flat colour, the colours may differ by at most 8 of 255. This catches a missing pale fill.
- A thin line drawn at another weight, or half a pixel over, counts as the same line.
- Drawings whose sizes differ by at most 2 pixels are compared over their common area, and a larger difference counts as disagreement. Poppler and Quartz ignore a page's /UserUnit, so they draw a page that sets it at another size.

### What the check cannot see

A drawing that leaves out one of these can still agree: a rule shorter than 30 points, a diagonal rule or a dashed one; a line touching other dark content, such as an underline touching letters; a line where a paler stripe of the same hue touches it; a pale hairline; a thin rule drawn paler, such as grey in place of black; a pale shape narrower than 9 pixels; a flat tint within 8 of 255 of the other drawing's; a small mark such as the dot on an i.

The check calls some pairs different that a person would call the same: a thick line drawn at another weight, the edge of a large letter a pixel over, a pale seam where two fills meet, an image resampled with softer edges, or a one-pixel line along the page's edge.

A person checked two samples of pairs by eye. Of 30 pairs the check marked the same, the person called 1 different: Ghostscript leaves out two small pale marks on one page. Of 20 pairs still marked different after the check began treating thin lines at another weight as the same line, the person called all 20 different; 19 of the 20 are on test files. Both samples were taken before the outside set changed, and 21 of the 30 and 19 of the 20 are on files still in the two sets.

Agreeing with most is evidence that renderers draw a page alike. Four renderers can share a mistake, and a renderer that stands alone can be the only one that follows the file.

The tool's README gives both samples in full: https://github.com/inkbar/inkbar/blob/main/comparison/README.md.

The comparison tool, with a full account of the method, is in the Inkbar repository: https://github.com/inkbar/inkbar/tree/main/comparison. The results file has the verdict for every pair of drawings of every page: https://inkbar.dev/pr-preview/pr-95/rendering/results.json.
