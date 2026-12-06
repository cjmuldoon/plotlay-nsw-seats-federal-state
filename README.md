# NSW seats, federal and state, 2010 to 2025

New South Wales elects 46 members to the House of Representatives and 93 to its Legislative Assembly. We put every federal election from 2010 to 2025 and every state election from 2015 to 2023 on the boundaries each was fought on, in Plotlay: each seat coloured by the party of the member declared elected, shaded from light (marginal) to full (safe) by the margin after preferences, and outlined where it went to a different party. One story stands out: independents, 4 seats at the first elections in the series and 15 at the latest. Drawn in [Plotlay](https://www.getplotlay.com). **Live version, with the video:** [getplotlay.com/showcase/nsw-seats-federal-state](https://www.getplotlay.com/showcase/nsw-seats-federal-state/)

![Two maps of New South Wales side by side: federal seats at the 2025 election and state seats at the 2023 election, each coloured by the party elected and shaded by margin. Independents are grey: Calare in the central west federally, and the large far western district of Barwon, with Murray and Orange, in the state map.](visuals/hero_16x9.jpg)

Independents won 15 of New South Wales’s 139 federal and state seats at the latest elections, up from 4 at the first elections in the series, as the AEC and the NSW Electoral Commission declared. Every NSW seat at every election since 2010, coloured by the party elected and shaded by margin.

[![Open in Plotlay](https://img.shields.io/badge/Open_in-Plotlay-1d4f91)](https://app.plotlay.io/?example=nsw-seats-federal-state&as=client)

| Figure | What |
|---|---|
| 15 of 139 | NSW seats won by independents at the latest elections: 6 of 46 federal (2025) and 9 of 93 state (2023) |
| 4 | at the first elections in the series: Lyne and New England federally in 2010, Sydney and Lake Macquarie in the state in 2015 |
| 0.01 | points: Bradfield’s margin in 2025, won by the independent Nicolette Boele from the Liberals |
| 16 of 93 | state seats that went to a different party in 2023; 6 in 2019 |
| 7 of 47 | federal seats in NSW that went to a different party in 2022, four of them to independents |

## What's here

| File | What |
|---|---|
| [`data/nsw_federal_every_election.csv`](data/nsw_federal_every_election.csv) | Every NSW federal seat at every election from 2010 to 2025, keyed by boundary set and code: member, party, the winner’s two-candidate share, margin, runner-up, as the AEC declared |
| [`data/nsw_state_every_election.csv`](data/nsw_state_every_election.csv) | Every NSW state seat at the 2015, 2019 and 2023 elections, the same fields, as the NSW Electoral Commission declared |
| [`data/numbers.json`](data/numbers.json) | The figures quoted on the page: seats by party, margin bands, independents and the seats that changed hands at each election, polling days |
| [`scripts/03_project.mjs`](scripts/03_project.mjs) | The example project (templates/nsw-seats-federal-state), made through Plotlay's connector as an agent would make it: NSW's federal divisions and state districts at every election (use_boundaries, year every), the results joined (add_public_data, au-results-fed and au-results-nsw at the every level), each coloured by party and shaded by margin in the AEC's bands with the seats that changed hands picked out (style_data_layer), both on one timeline of polling days (seats_over_time), and a chart of the seats won by independents at each election. |
| [`scripts/frames.mjs`](scripts/frames.mjs) | Frames for "NSW seats, federal and state" from the app itself (the seats-over-time feature, PR #1015): the federal and NSW every-election layers added as a person adds them (Add data, Public data, Every election), kept to NSW, coloured by party and shaded by margin in the AEC's bands, the seats that changed hands outlined; then stills of the map with the app's panels hidden, a 3D pass over Sydney raised by margin, and the app itself with both on one timeline, side by side. |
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
- Parties are grouped as the results data groups them (Liberal, Nationals, Labor, Greens, Shooters, Fishers and Farmers, Independent). An independent is whoever stood as one at that election.
- A seat is matched to the one before by name. A renamed seat (Throsby became Whitlam in 2016) counts as new, not as a change of hands.
- Federal elections are on the ABS’s Commonwealth Electoral Divisions for each set of boundaries (2011, 2016, 2018, 2021, 2024); state elections on its State Electoral Divisions (2016, 2021, 2025). The 2015 NSW election is drawn on the 2016 set, which holds the 2013 redistribution’s lines.

## Credits

Results: © Commonwealth of Australia (Australian Electoral Commission), results.aec.gov.au, CC BY 4.0; © State of New South Wales through the NSW Electoral Commission, CC BY 4.0 (changes made). Members’ names: Parliament of Australia, Parliamentary Handbook; Parliament of New South Wales. Boundaries: Australian Bureau of Statistics, ASGS Commonwealth and State Electoral Divisions, CC BY 4.0 (2011 to 2018 sets CC BY 2.5 AU); simplified and converted by Plotlay. Map: Plotlay’s own base map from OpenStreetMap data (ODbL).
