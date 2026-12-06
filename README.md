# NSW independents, 1901 to 2025

New South Wales elects 46 members to the House of Representatives and 93 to its Legislative Assembly. After the 2025 federal election and the 2023 state election, 15 of those 139 seats were held by independents: 6 federal and 9 state. Counted back through every election to Federation, that is the most since 1904. In 1901 the state’s new parliament had 12 independents; from 1904 to 2021 the combined count never passed 8. We charted the count year by year and put every election since 2010 on the boundaries it was fought on, in Plotlay, with each independent’s seat picked out. Drawn in [Plotlay](https://www.getplotlay.com). **Live version, with the video:** [getplotlay.com/showcase/nsw-seats-federal-state](https://www.getplotlay.com/showcase/nsw-seats-federal-state/)

![Two maps of New South Wales side by side: federal seats at the 2025 election and state seats at the 2023 election, each coloured by the party elected and shaded by margin. Independents are grey: Calare in the central west federally, and the large far western district of Barwon, with Murray and Orange, in the state map.](visuals/hero_16x9.jpg)

Independents held 15 of New South Wales’s 139 federal and state seats after the 2025 federal and 2023 state elections, the most since 1904. From 1904 to 2021 there were never more than 8. Every NSW seat at every election since 2010 on the map, the count back to 1901 from the results archive.

[![Open in Plotlay](https://img.shields.io/badge/Open_in-Plotlay-1d4f91)](https://app.plotlay.io/?example=nsw-seats-federal-state&as=client)

| Figure | What |
|---|---|
| 15 of 139 | NSW federal and state seats held by independents after the 2025 federal and 2023 state elections: 6 of 46 federal and 9 of 93 state |
| 1904 | the last time NSW had more: 12 state independents from 1901 to 1904 |
| 8 | the most at any time from 1904 to 2021 (1990 and 2011) |
| 6 | federal independents in NSW in 2025, the most ever; the previous high was 2 |
| 0.01 | points: Bradfield’s margin in 2025, won by the independent Nicolette Boele from the Liberals |

## What's here

| File | What |
|---|---|
| [`data/nsw_federal_every_election.csv`](data/nsw_federal_every_election.csv) | Every NSW federal seat at every election from 2010 to 2025, keyed by boundary set and code: member, party, the winner’s two-candidate share, margin, runner-up, as the AEC declared |
| [`data/nsw_state_every_election.csv`](data/nsw_state_every_election.csv) | Every NSW state seat at the 2015, 2019 and 2023 elections, the same fields, as the NSW Electoral Commission declared |
| [`data/numbers.json`](data/numbers.json) | The figures quoted on the page: seats by party, margin bands, independents and the seats that changed hands at each election, polling days |
| [`data/nsw_independents_by_year.csv`](data/nsw_independents_by_year.csv) | Independents in NSW’s federal and state seats at the end of each year, 1901 to 2025, with the seats: members recorded as Independent in Plotlay’s results archive (AEC and NSW Electoral Commission results; before 2004 federally and 2015 in the state, the Parliament of Australia’s Parliamentary Handbook and Wikipedia’s election articles, CC BY-SA 4.0). Counts only |
| [`scripts/03_project.mjs`](scripts/03_project.mjs) | The example project (templates/nsw-seats-federal-state), made through Plotlay's connector as an agent would make it: NSW's federal divisions and state districts at every election (use_boundaries, year every), the results joined (add_public_data, au-results-fed and au-results-nsw at the every level), each coloured by party and shaded by margin in the AEC's bands with the seats that changed hands picked out (style_data_layer), both on one timeline of polling days (seats_over_time), and a chart of the seats won by independents at each election. |
| [`scripts/04_chart_long.mjs`](scripts/04_chart_long.mjs) | NSW independents, 1901 to 2025: the members sitting as independents in NSW's federal and state seats at the end of each year (each house as its latest general election left it; "Independent" as the results record the member's party, not "Independent Labor" and the like), stacked columns drawn by the connector's export_chart. |
| [`scripts/frames.mjs`](scripts/frames.mjs) | Frames for "NSW seats, federal and state" from the app itself (the seats-over-time feature, PR #1015): the federal and NSW every-election layers added as a person adds them (Add data, Public data, Every election), kept to NSW, coloured by party and shaded by margin in the AEC's bands, the seats that changed hands outlined; then stills of the map with the app's panels hidden, a 3D pass over Sydney raised by margin, and the app itself with both on one timeline, side by side. |
| [`scripts/frames_ind.mjs`](scripts/frames_ind.mjs) | Frames for the NSW independents story (7 Dec, after review): the same layers as frames.mjs, every seat a pale grey and the seats an independent won lit in amber (a custom palette on party_group, as Style > Colours sets it), statewide and over Sydney, federal 2010 to 2025 and state 2015 to 2023, each independent named (pins.json, names-ind.json). |
| [`scripts/page_pics.py`](scripts/page_pics.py) | The page's pictures from the app's own stills (frames.mjs): the map key (each party's ramp, marginal to safe, as the app's legend draws it) and the seats named, written to charts/_{16x9,1x1}.png for make_page.py. |
| [`common/`](common) | The harness that runs Plotlay’s connector tools in Node against a Plotlay checkout, the chart renderer, and the population-weighted overlaps |
| [`visuals/`](visuals) | The charts and maps (JPEG, wide ones also SVG) and the video |

The CSVs load as they are into Power BI or pandas. The scripts run against a checkout of Plotlay (they use its engine and connector code) and the public boundary and data files it reads.

## Method

- **One colour a seat.** Each NSW seat on the boundaries in force at that election, coloured by the party of the member the commission declared elected. Independents are grey.
- **Shaded by margin.** The winner’s two-candidate share after preferences, less 50, in the AEC’s own bands: marginal under 6 points (lightest), fairly safe 6 to 10, safe over 10 (full colour).
- **Outlined where it changed hands.** A seat whose winner’s party differs from the winner of the seat of the same name at the general election before. By-elections in between are not counted, and a seat counts as changed when its member was elected for a different party, even if the member is the same person.

## Read it carefully

- Results are as declared by the Australian Electoral Commission and the NSW Electoral Commission. The margin is from the final two-candidate count, between whichever two candidates finished first and second, so it is not a two-party Labor against Liberal figure.
- Parties are grouped as the results data groups them (Liberal, Nationals, Labor, Greens, Shooters, Fishers and Farmers, Independent). An independent is whoever stood as one at that election. The count back to 1901 takes members recorded as “Independent” only: labels such as Independent Labor or Independent Liberal are left out (counting them, the most after 1904 is 10, from 1941 to 1946). By-elections and members leaving their party between elections are not counted.
- The results before 2004 (federal) and before 2015 (state) come from the Parliament of Australia’s Parliamentary Handbook and Wikipedia’s election articles, not from the commissions. Seat maps start in 2010 (federal) and 2015 (state); the earlier years are in the chart only.
- A seat is matched to the one before by name. A renamed seat (Throsby became Whitlam in 2016) counts as new, not as a change of hands.
- Federal elections are on the ABS’s Commonwealth Electoral Divisions for each set of boundaries (2011, 2016, 2018, 2021, 2024); state elections on its State Electoral Divisions (2016, 2021, 2025). The 2015 NSW election is drawn on the 2016 set, which holds the 2013 redistribution’s lines.

## Credits

Results: © Commonwealth of Australia (Australian Electoral Commission), results.aec.gov.au, CC BY 4.0; © State of New South Wales through the NSW Electoral Commission, CC BY 4.0 (changes made). Independents by year before 2004 (federal) and 2015 (state): Parliament of Australia, Parliamentary Handbook; Wikipedia contributors, the New South Wales and federal election articles, CC BY-SA 4.0. Members’ names: Parliament of Australia, Parliamentary Handbook; Parliament of New South Wales. Boundaries: Australian Bureau of Statistics, ASGS Commonwealth and State Electoral Divisions, CC BY 4.0 (2011 to 2018 sets CC BY 2.5 AU); simplified and converted by Plotlay. Map: Plotlay’s own base map from OpenStreetMap data (ODbL).
