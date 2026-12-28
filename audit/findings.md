# Audit of companies.csv

600 companies, 7 columns. Written by `audit_companies.py`; line numbers count the header as line 1.

## 1. Summary of checks

| Check | Found |
|---|---|
| Rows that do not parse | 0 |
| Company numbers in the wrong format | 0 |
| Company numbers used more than once (ignoring case, spaces, dashes) | 0 |
| Company numbers that disagree with state, year or company type | 0 |
| State spellings that need merging | 0 |
| Status spellings that need merging | 0 |
| Dirty rows | 0 |
| Companies whose exact name another company also has | 308 of 600 (51%) |
| Companies with an old name | 90 of 600 (15%) |

## 2. Company numbers

Wrong format:

None.

Repeated:

None.

Disagree with the rest of the row:

None.

Gap between the last six digits of one row and the next: 137 in 599 of 599 cases.

Industry digits: 2 of 60 companies named "Textiles" have a textile or clothing code (13, 14, 17, 18).

## 3. State and status

| State | Companies |
|---|---|
| Uttar Pradesh | 70 |
| Delhi | 70 |
| Gujarat | 67 |
| Rajasthan | 65 |
| Karnataka | 62 |
| Maharashtra | 60 |
| West Bengal | 57 |
| Tamil Nadu | 52 |
| Kerala | 52 |
| Telangana | 45 |

| Status | Companies |
|---|---|
| Active | 339 |
| Amalgamated | 91 |
| Strike Off | 85 |
| Under Liquidation | 85 |

Other spellings:

None.

State and status together: 40 of 40 combinations have companies; the smallest has 4.
Name and state together: 539 of 2600 combinations have companies, so a name search plus a state filter is usually empty.

## 4. Dirty rows

Checked for blanks, stray spaces, placeholders, hidden or non-ASCII characters, one-case names, formulas or markup, bad or future dates, bad or zero capital, and names without Limited.

None.

## 5. Names shared by several companies

- Exact same name as another company: 308 of 600 (51%), across 132 names.
- Same first words once Private, Limited and India are ignored: 517 of 600 (86%).
- Longest name: 45 characters.

There are 236 pairs of companies with identical names. What fails to separate them:

| If you only show | Pairs that still look identical |
|---|---|
| name | 236 |
| name + status | 91 |
| name + state | 30 |
| name + year | 6 |
| name + state + status | 8 |
| name + state + year | 1 |
| name + state + status + year | 0 |

## 6. The 20 most alike names

All 20 have identical names, so they are ranked by how little else separates them: same state first, then same status, then closest incorporation dates. The company number always differs.

| # | Name | Company numbers | What tells them apart |
|---|---|---|---|
| 1 | Manthan Logistics Private Limited | U16488TG1997PTC100685<br>U98736TG2000PTC157129 | incorporated: 1997-10-23 / 2000-12-05<br>capital: 42900000 / 32800000<br>old name: Harbourly Electricals Private Limited / Harbourly Trading Pvt Ltd |
| 2 | Yashodeep Agro Private Limited | U80156RJ2000PTC102055<br>U88446RJ1997PTC180419 | incorporated: 2000-10-02 / 1997-07-24<br>capital: 4900000 / 16600000 |
| 3 | Devgiri Chemicals Private Limited | U52469TN2007PTC116303<br>U82121TN2018PTC174117 | incorporated: 2007-07-28 / 2018-01-25<br>capital: 24000000 / 35100000<br>old name: Udayan Chemicals Pvt Ltd / none |
| 4 | Devgiri Agro Private Limited | U68945UP1997PTC109727<br>U83523UP2008PTC136853 | incorporated: 1997-02-19 / 2008-05-25<br>capital: 12900000 / 1500000 |
| 5 | Indrayani Chemicals Private Limited | U56674RJ1991PTC160417<br>U28295RJ2014PTC169596 | incorporated: 1991-04-06 / 2014-12-16<br>capital: 11100000 / 31100000 |
| 6 | Orchidale Software Private Limited | U37930UP2024PTC116440<br>U29080UP1998PTC153567 | incorporated: 2024-11-20 / 1998-09-05<br>capital: 10600000 / 13100000 |
| 7 | Yashodeep Agro Private Limited | U20269DL1985PTC126715<br>U49764DL2015PTC170829 | incorporated: 1985-12-15 / 2015-12-26<br>capital: 46700000 / 2400000 |
| 8 | Falconry Healthcare India Private Limited | U53131KA2023PTC103014<br>U86183KA1989PTC120002 | incorporated: 2023-02-20 / 1989-12-20<br>capital: 29300000 / 8000000 |
| 9 | Everline Agro Private Limited | U55060GJ1987PTC151649<br>U97818GJ1987PTC174665 | status: Strike Off / Under Liquidation<br>incorporated: 1987-11-18 / 1987-05-27<br>capital: 30400000 / 29500000<br>old name: Manthan Agro Pvt Ltd / none |
| 10 | Parvatiya Trading Private Limited | U77625KA1992PTC100548<br>U32060KA1993PTC130414 | status: Active / Strike Off<br>incorporated: 1992-08-08 / 1993-05-17<br>capital: 46700000 / 4000000 |
| 11 | Quillon Chemicals Private Limited | U88284RJ2019PTC141648<br>U13260RJ2016PTC162472 | status: Under Liquidation / Active<br>incorporated: 2019-04-13 / 2016-07-28<br>capital: 23300000 / 33100000 |
| 12 | Zephyrus Healthcare India Private Limited | U24696KA2011PTC105754<br>U29338KA2014PTC124523 | status: Amalgamated / Active<br>incorporated: 2011-06-24 / 2014-09-15<br>capital: 19600000 / 36000000 |
| 13 | Jaldhara Infra Private Limited | U94425RJ1996PTC134250<br>U35128RJ1992PTC135346 | status: Under Liquidation / Active<br>incorporated: 1996-02-07 / 1992-11-05<br>capital: 24700000 / 35400000 |
| 14 | Jaldhara Healthcare Private Limited | U68183UP1994PTC132058<br>U93293UP1990PTC158225 | status: Active / Strike Off<br>incorporated: 1994-07-07 / 1990-10-17<br>capital: 35600000 / 32000000<br>old name: Indrayani Trading Pvt Ltd / Yashodeep Logistics Pvt Ltd |
| 15 | Orchidale Steels Private Limited | U49057GJ2016PTC151238<br>U75793GJ2012PTC153156 | status: Active / Amalgamated<br>incorporated: 2016-03-17 / 2012-06-18<br>capital: 33700000 / 41300000 |
| 16 | Vasundhra Healthcare Private Limited | U69439KL2013PTC117536<br>U80635KL2019PTC169733 | status: Under Liquidation / Active<br>incorporated: 2013-07-28 / 2019-10-05<br>capital: 20200000 / 36300000<br>old name: none / Harbourly Electricals Pvt Ltd |
| 17 | Bluepeak Trading Private Limited | U15116WB1993PTC101096<br>U97771WB2000PTC128496 | status: Amalgamated / Under Liquidation<br>incorporated: 1993-10-15 / 2000-01-10<br>capital: 8300000 / 12200000 |
| 18 | Kaveriya Trading Private Limited | U34950MH2019PTC101370<br>U66002MH2011PTC161650 | status: Strike Off / Under Liquidation<br>incorporated: 2019-05-11 / 2011-08-08<br>capital: 8500000 / 36500000 |
| 19 | Indrayani Chemicals Private Limited | U28295RJ2014PTC169596<br>U92391RJ2004PTC176994 | status: Active / Amalgamated<br>incorporated: 2014-12-16 / 2004-08-10<br>capital: 31100000 / 22200000<br>old name: none / Lotusfield Steels Pvt Ltd |
| 20 | Sahyadriya Healthcare Private Limited | U17981RJ2009PTC100822<br>U29020RJ1998PTC111234 | status: Amalgamated / Under Liquidation<br>incorporated: 2009-04-28 / 1998-09-09<br>capital: 34000000 / 45900000 |

Names that are not identical but score above 90% alike:

| Alike | Name | Name | Companies |
|---|---|---|---|
| 97.7% | Yashodeep Healthcare (India) Private Limited | Yashodeep Healthcare India Private Limited | 1 and 2 |
| 97.6% | Indrayani Packaging (India) Private Limited | Indrayani Packaging India Private Limited | 1 and 1 |
| 97.5% | Everline Textiles (India) Private Limited | Everline Textiles India Private Limited | 1 and 1 |
| 97.4% | Orchidale Steels (India) Private Limited | Orchidale Steels India Private Limited | 1 and 1 |
| 97.3% | Jaldhara Infra (India) Private Limited | Jaldhara Infra India Private Limited | 1 and 1 |
| 97.2% | Aarohan Infra (India) Private Limited | Aarohan Infra India Private Limited | 1 and 1 |
| 96.2% | Udayan Agro (India) Limited | Udayan Agro India Limited | 1 and 1 |
| 94.0% | Indrayani Electricals India Private Limited | Udayan Electricals India Private Limited | 1 and 1 |
| 93.7% | Indrayani Chemicals India Private Limited | Udayan Chemicals India Private Limited | 1 and 1 |
| 93.0% | Indrayani Electricals Private Limited | Udayan Electricals Private Limited | 2 and 2 |
| 92.8% | Indrayani Healthcare Private Limited | Udayan Healthcare Private Limited | 2 and 2 |
| 92.7% | Aarohan Electricals India Private Limited | Manthan Electricals India Private Limited | 2 and 1 |
| 92.5% | Indrayani Chemicals Private Limited | Udayan Chemicals Private Limited | 3 and 1 |
| 92.5% | Westbrooke Steels India Private Limited | Westbrooke Textiles India Private Limited | 1 and 1 |
| 92.5% | Vasundhra Electricals India Private Limited | Vasundhra Electricals Private Limited | 2 and 1 |
| 92.5% | Tarangini Electricals India Private Limited | Tarangini Electricals Private Limited | 1 and 1 |
| 92.5% | Indrayani Electricals India Private Limited | Indrayani Electricals Private Limited | 1 and 2 |
| 92.5% | Harbourly Electricals India Private Limited | Harbourly Electricals Private Limited | 1 and 1 |
| 92.3% | Yashodeep Healthcare India Private Limited | Yashodeep Healthcare Private Limited | 2 and 1 |
| 92.3% | Westbrooke Packaging India Private Limited | Westbrooke Packaging Private Limited | 1 and 3 |

## 7. Old names

- 90 of 600 (15%) have one. Cells holding more than one old name: 0. There is no column for the date of the change.
- Endings used in old names: Private Limited 42, Pvt Ltd 35, Limited 13.
- Endings used in current names: Private Limited 506, Limited 94.
- 53 of 90 old names are also the current name of a different company; for 31, that other company is Active.
- 5 old names belong to more than one company.

Old names that are now someone else's name:

| Old name | Company that used to have it | Company that has it now |
|---|---|---|
| Harbourly Electricals Private Limited | Manthan Logistics Private Limited (U16488TG1997PTC100685) | Harbourly Electricals Private Limited (U78609RJ2019PTC145210, Active) |
| Udayan Healthcare Limited | Vasundhra Packaging Limited (U86586MH2014PLC102740) | Udayan Healthcare Limited (U42279DL2015PLC104384, Active)<br>Udayan Healthcare Limited (U36867UP2001PLC136990, Active) |
| Parvatiya Agro Pvt Ltd | Chandika Agro Private Limited (U79530TN2001PTC112330) | Parvatiya Agro Private Limited (U72092WB2015PTC111645, Amalgamated) |
| Vasundhra Healthcare Private Limited | Westbrooke Foods Private Limited (U42723KL2017PTC114385) | Vasundhra Healthcare Private Limited (U69439KL2013PTC117536, Under Liquidation)<br>Vasundhra Healthcare Private Limited (U80635KL2019PTC169733, Active) |
| Lotusfield Healthcare Pvt Ltd | Tarangini Foods Private Limited (U95186RJ1992PTC115207) | Lotusfield Healthcare Private Limited (U90022DL2017PTC126578, Strike Off) |
| Devgiri Software Pvt Ltd | Orchidale Foods Private Limited (U42433UP1990PTC116029) | Devgiri Software Private Limited (U58578KA1989PTC136031, Under Liquidation) |
| Udayan Chemicals Pvt Ltd | Devgiri Chemicals Private Limited (U52469TN2007PTC116303) | Udayan Chemicals Private Limited (U59778KL1992PTC131373, Amalgamated) |
| Rangoliya Chemicals Pvt Ltd | Devgiri Infra Private Limited (U99924WB1995PTC116988) | Rangoliya Chemicals Private Limited (U69098MH2014PTC121372, Active)<br>Rangoliya Chemicals Private Limited (U31132MH1999PTC167404, Amalgamated)<br>Rangoliya Chemicals Private Limited (U28050GJ2000PTC178227, Under Liquidation) |
| Tarangini Healthcare Pvt Ltd | Girnar Healthcare Private Limited (U29988TG1989PTC117262) | Tarangini Healthcare Private Limited (U59649WB2003PTC144114, Strike Off) |
| Vasundhra Textiles Private Limited | Girnar Steels India Private Limited (U49748UP2014PTC119317) | Vasundhra Textiles Private Limited (U98873UP2015PTC162061, Strike Off) |
| Parvatiya Healthcare Limited | Yashodeep Chemicals Limited (U98966KA1996PLC120413) | Parvatiya Healthcare Limited (U79184TG2002PLC114522, Under Liquidation) |
| Quillon Trading Pvt Ltd | Manthan Infra Private Limited (U70324KL1998PTC122057) | Quillon Trading Private Limited (U72647TN2003PTC153019, Under Liquidation) |
| Nilgirica Foods Private Limited | Nilgirica Electricals Private Limited (U89543RJ2020PTC122468) | Nilgirica Foods Private Limited (U84331KA1987PTC148498, Strike Off) |
| Jaldhara Healthcare Private Limited | Nilgirica Agro India Private Limited (U18346GJ2013PTC126030) | Jaldhara Healthcare Private Limited (U68183UP1994PTC132058, Active)<br>Jaldhara Healthcare Private Limited (U44194RJ1995PTC142881, Active)<br>Jaldhara Healthcare Private Limited (U93293UP1990PTC158225, Strike Off) |
| Everline Steels Private Limited | Bluepeak Healthcare Private Limited (U26088TG2021PTC126852) | Everline Steels Private Limited (U75622MH2000PTC154800, Active) |
| Indrayani Healthcare Private Limited | Jaldhara Trading Private Limited (U24017WB2005PTC127948) | Indrayani Healthcare Private Limited (U76948MH1992PTC107398, Active)<br>Indrayani Healthcare Private Limited (U85430KL1987PTC142059, Amalgamated) |
| Westbrooke Healthcare Private Limited | Aarohan Logistics Private Limited (U19826UP2022PTC129318) | Westbrooke Healthcare Private Limited (U84481UP1999PTC159184, Active) |
| Quillon Packaging Pvt Ltd | Westbrooke Textiles Private Limited (U11134TN2000PTC130551) | Quillon Packaging Private Limited (U54976MH1996PTC143292, Active) |
| Indrayani Trading Pvt Ltd | Jaldhara Healthcare Private Limited (U68183UP1994PTC132058) | Indrayani Trading Private Limited (U87127GJ2011PTC125619, Under Liquidation)<br>Indrayani Trading Private Limited (U71977RJ1991PTC131099, Under Liquidation) |
| Udayan Agro Private Limited | Aarohan Software Private Limited (U27749GJ2000PTC133565) | Udayan Agro Private Limited (U80484KL2003PTC175076, Active) |
| Tarangini Software Pvt Ltd | Quillon Chemicals Private Limited (U80695UP2020PTC137812) | Tarangini Software Private Limited (U63063RJ2001PTC139319, Strike Off) |
| Parvatiya Packaging Private Limited | Lotusfield Chemicals India Private Limited (U37497DL2000PTC137949) | Parvatiya Packaging Private Limited (U21607TG1997PTC132743, Under Liquidation)<br>Parvatiya Packaging Private Limited (U24343UP2014PTC151923, Active) |
| Udayan Textiles Private Limited | Bluepeak Textiles Private Limited (U56965RJ2019PTC139456) | Udayan Textiles Private Limited (U84444MH1986PTC107261, Strike Off) |
| Kaveriya Chemicals Private Limited | Sahyadriya Foods Private Limited (U58638TG1987PTC139867) | Kaveriya Chemicals Private Limited (U55876TG1990PTC102192, Amalgamated)<br>Kaveriya Chemicals Private Limited (U27588WB2018PTC134387, Active)<br>Kaveriya Chemicals Private Limited (U83575UP2009PTC143840, Active) |
| Quillon Textiles Private Limited | Indrayani Healthcare Private Limited (U85430KL1987PTC142059) | Quillon Textiles Private Limited (U70670WB2013PTC118084, Active) |
| Manthan Infra Private Limited | Kaveriya Logistics Private Limited (U60724RJ2023PTC142470) | Manthan Infra Private Limited (U67404TN1997PTC113974, Active)<br>Manthan Infra Private Limited (U70324KL1998PTC122057, Active) |
| Indrayani Steels Limited | Girnar Trading Limited (U96644TG2011PLC145073) | Indrayani Steels Limited (U80811WB2021PLC107124, Active) |
| Jaldhara Textiles Private Limited | Lotusfield Packaging India Private Limited (U46621GJ2024PTC145621) | Jaldhara Textiles Private Limited (U66525TN1999PTC142333, Active)<br>Jaldhara Textiles Private Limited (U48920KL2017PTC144662, Active)<br>Jaldhara Textiles Private Limited (U33735DL1986PTC169185, Active) |
| Devgiri Electricals Private Limited | Zephyrus Trading India Private Limited (U66355MH2003PTC146991) | Devgiri Electricals Private Limited (U24572WB2003PTC170966, Active) |
| Lotusfield Healthcare Pvt Ltd | Udayan Packaging Private Limited (U60065GJ2012PTC149868) | Lotusfield Healthcare Private Limited (U90022DL2017PTC126578, Strike Off) |
| Vasundhra Agro Pvt Ltd | Everline Packaging Private Limited (U22249TG2009PTC150005) | Vasundhra Agro Private Limited (U74772KA2005PTC106850, Active)<br>Vasundhra Agro Private Limited (U40733RJ1986PTC180830, Strike Off) |
| Manthan Agro Pvt Ltd | Everline Agro Private Limited (U55060GJ1987PTC151649) | Manthan Agro Private Limited (U98838TN2007PTC117673, Amalgamated) |
| Aarohan Foods Pvt Ltd | Yashodeep Foods India Private Limited (U86370TN2015PTC152471) | Aarohan Foods Private Limited (U26090DL2003PTC124112, Under Liquidation)<br>Aarohan Foods Private Limited (U30439MH2002PTC168500, Under Liquidation) |
| Zephyrus Textiles Pvt Ltd | Sahyadriya Textiles Private Limited (U48161TG1999PTC154389) | Zephyrus Textiles Private Limited (U83648DL2019PTC167678, Strike Off) |
| Vasundhra Software Pvt Ltd | Everline Steels Private Limited (U75622MH2000PTC154800) | Vasundhra Software Private Limited (U10324KL2021PTC125208, Amalgamated) |
| Zephyrus Logistics Pvt Ltd | Tarangini Logistics India Private Limited (U57492WB1988PTC158362) | Zephyrus Logistics Private Limited (U43191KA2020PTC101644, Strike Off) |
| Lotusfield Software Pvt Ltd | Yashodeep Healthcare India Private Limited (U53389TG2014PTC159869) | Lotusfield Software Private Limited (U38073MH1994PTC124797, Active) |
| Udayan Software Pvt Ltd | Zephyrus Software Private Limited (U69134MH2015PTC163020) | Udayan Software Private Limited (U56766TG2018PTC170281, Active) |
| Quillon Agro Private Limited | Westbrooke Foods (India) Private Limited (U70390KA1988PTC163979) | Quillon Agro Private Limited (U35784DL2016PTC130003, Under Liquidation)<br>Quillon Agro Private Limited (U20733UP1987PTC136716, Under Liquidation) |
| Vasundhra Packaging Private Limited | Indrayani Electricals Private Limited (U89670UP1998PTC167541) | Vasundhra Packaging Private Limited (U92931MH1996PTC131647, Active) |
| Indrayani Foods Private Limited | Udayan Textiles India Private Limited (U52197KA2009PTC169048) | Indrayani Foods Private Limited (U89020GJ2020PTC155622, Active)<br>Indrayani Foods Private Limited (U77207UP1990PTC163842, Amalgamated) |
| Harbourly Electricals Pvt Ltd | Vasundhra Healthcare Private Limited (U80635KL2019PTC169733) | Harbourly Electricals Private Limited (U78609RJ2019PTC145210, Active) |
| Manthan Electricals Private Limited | Vasundhra Steels Private Limited (U44070UP2023PTC172199) | Manthan Electricals Private Limited (U64626RJ1994PTC147539, Active) |
| Udayan Electricals Private Limited | Lotusfield Foods Private Limited (U41312GJ2012PTC172336) | Udayan Electricals Private Limited (U55338UP1985PTC119865, Active)<br>Udayan Electricals Private Limited (U33701WB2020PTC143155, Active) |
| Westbrooke Chemicals Private Limited | Orchidale Healthcare India Private Limited (U76073DL2005PTC175898) | Westbrooke Chemicals Private Limited (U16054DL2019PTC160828, Active)<br>Westbrooke Chemicals Private Limited (U59879KL2008PTC171514, Active) |
| Everline Agro Private Limited | Vasundhra Packaging India Private Limited (U86806TN2019PTC176857) | Everline Agro Private Limited (U55060GJ1987PTC151649, Strike Off)<br>Everline Agro Private Limited (U97818GJ1987PTC174665, Under Liquidation) |
| Parvatiya Foods Limited | Jaldhara Software Limited (U45284KA1992PLC177953) | Parvatiya Foods Limited (U82483KL1990PLC168637, Under Liquidation) |
| Indrayani Healthcare Private Limited | Rangoliya Chemicals Private Limited (U28050GJ2000PTC178227) | Indrayani Healthcare Private Limited (U76948MH1992PTC107398, Active)<br>Indrayani Healthcare Private Limited (U85430KL1987PTC142059, Amalgamated) |
| Aarohan Foods Pvt Ltd | Parvatiya Packaging India Private Limited (U96869UP1985PTC178638) | Aarohan Foods Private Limited (U26090DL2003PTC124112, Under Liquidation)<br>Aarohan Foods Private Limited (U30439MH2002PTC168500, Under Liquidation) |
| Rangoliya Logistics Private Limited | Udayan Steels India Private Limited (U80286UP1986PTC179186) | Rangoliya Logistics Private Limited (U62781DL1993PTC127400, Active)<br>Rangoliya Logistics Private Limited (U98761KA1993PTC136579, Under Liquidation) |
| Manthan Healthcare Pvt Ltd | Nilgirica Packaging Private Limited (U56181UP1985PTC179871) | Manthan Healthcare Private Limited (U25695RJ1996PTC134524, Active) |
| Harbourly Electricals Limited | Yashodeep Foods Limited (U24342WB1990PLC180556) | Harbourly Electricals Limited (U51316GJ2005PLC151786, Active) |
| Bluepeak Chemicals Pvt Ltd | Nilgirica Steels India Private Limited (U17006TN2015PTC180967) | Bluepeak Chemicals Private Limited (U61825MH1991PTC101233, Active) |

Old names used by more than one company:

| Old name | Companies |
|---|---|
| Harbourly Electricals Private Limited | Manthan Logistics Private Limited (U16488TG1997PTC100685)<br>Vasundhra Healthcare Private Limited (U80635KL2019PTC169733) |
| Lotusfield Healthcare Pvt Ltd | Tarangini Foods Private Limited (U95186RJ1992PTC115207)<br>Udayan Packaging Private Limited (U60065GJ2012PTC149868) |
| Indrayani Healthcare Private Limited | Jaldhara Trading Private Limited (U24017WB2005PTC127948)<br>Rangoliya Chemicals Private Limited (U28050GJ2000PTC178227) |
| Rangoliya Steels Private Limited | Bluepeak Packaging India Private Limited (U49853GJ1988PTC142196)<br>Kaveriya Trading Private Limited (U36548UP1993PTC155348)<br>Lotusfield Agro Private Limited (U15726GJ2024PTC157266) |
| Aarohan Foods Pvt Ltd | Yashodeep Foods India Private Limited (U86370TN2015PTC152471)<br>Parvatiya Packaging India Private Limited (U96869UP1985PTC178638) |

## 8. Matching test

Hand-picked searches, each scored against the closest name in the file. The same search is tried against the whole name, and with only its first word against the first words in the file.

| Search | Really | Whole name | Whole name, with Private Limited typed | Closest | First word only |
|---|---|---|---|---|---|
| Kaveri Trading | in the file, misspelled | 0.61 | 0.97 | Kaveriya Trading Private Limited | 0.86 kaveriya |
| Nilgiri Foods | in the file, misspelled | 0.72 | 0.97 | Nilgirica Foods Private Limited | 0.88 nilgirica |
| Westbrook Steel | in the file, misspelled | 0.75 | 0.97 | Westbrooke Steels Private Limited | 0.95 westbrooke |
| Manthan Logistic | in the file, misspelled | 0.78 | 0.98 | Manthan Logistics Private Limited | 1.00 manthan |
| Sahyadri Textile | in the file, misspelled | 0.63 | 0.96 | Sahyadriya Textiles Private Limited | 0.89 sahyadriya |
| Vasundara Chemicals | in the file, misspelled | 0.67 | 0.97 | Vasundhra Chemicals Private Limited | 0.89 vasundhra |
| Yashdeep Agro | in the file, misspelled | 0.74 | 0.98 | Yashodeep Agro Private Limited | 0.94 yashodeep |
| Orchidel Infra | in the file, misspelled | 0.58 | 0.95 | Orchidale Infra Private Limited | 0.82 orchidale |
| Indrayni Health Care | in the file, misspelled | 0.68 | 0.97 | Indrayani Healthcare Private Limited | 0.94 indrayani |
| Jaldhra Steel | in the file, misspelled | 0.59 | 0.97 | Jaldhara Steels Private Limited | 0.93 jaldhara |
| Reliance Textiles | not in the file | 0.56 | 0.87 | Rangoliya Textiles Private Limited | 0.62 everline |
| Tata Steels | not in the file | 0.56 | 0.89 | Udayan Steels Private Limited | 0.46 tarangini |
| Sharma Trading | not in the file | 0.58 | 0.91 | Sahyadriya Trading Private Limited | 0.62 sahyadriya |
| Mehta Foods | not in the file | 0.48 | 0.86 | Aarohan Foods Private Limited | 0.50 manthan |
| Wipro Infra | not in the file | 0.42 | 0.87 | Girnar Infra Private Limited | 0.40 westbrooke |
| Infosys Software | not in the file | 0.48 | 0.86 | Girnar Software Private Limited | 0.38 indrayani |

| Method | Lowest score for a misspelled real company | Highest score for a company not in the file |
|---|---|---|
| Whole name, as typed | 0.58 | 0.58 |
| Whole name, with Private Limited typed | 0.95 | 0.91 |
| First word only | 0.82 | 0.62 |

Names are built from 25 first words and 12 second words.
One-word searches return many companies: first words 15 to 31 each, second words 37 to 65 each.

## 9. Dates and capital

- Incorporated between 1985-01-05 and 2024-12-17. No day of the month is later than 28.
- Paid-up capital from Rs 200000 to Rs 49900000; 600 of 600 values are whole lakhs.
- The file does not say when it was exported.
