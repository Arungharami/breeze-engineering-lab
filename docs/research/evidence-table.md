# Literature evidence table

Updated 2026-12-09. One row per reference in `lib/references.ts`. Four separate levels are recorded and never merged:

1. **Metadata verified**: title, authors, venue, year and DOI checked against Crossref (all 22, on 2026-12-07).
2. **Abstract reviewed**: notes taken from the abstract only (PubMed on 2026-12-08, or the OpenAlex record on 2026-12-09). Numbers are as the abstract states them; conditions may be missing.
3. **Full text reviewed**: the paper itself was read. On 2026-12-09 this was done by the AI assistant, and the sections read are listed in each record's note. The project lead has not yet checked these notes.
4. **Engineering parameter verified**: a value from the source was checked independently, for example by reproducing a worked example by hand.

Research status stays "to-review" for every record: none has been reviewed by the project lead.

## Summary

| Level | Count | References |
|---|---|---|
| Metadata verified | 22 of 22 | all |
| Full text reviewed (AI) | 3 | DuBois 1916, Hong 2019, Dąbrowska 2025 |
| Abstract only | 13 | 10 from PubMed, 3 from OpenAlex (NIOSH 2016, Mokhtari 2014, Mokhtari 2015) |
| Nothing read | 6 | Havenith 1999, Zalba 2003, Wan 2018, Zhao 2013, Feng 2018, IEC 62133-2 |
| Engineering parameter verified | 1 | DuBois 1916 (formula constants; the paper's 150 cm / 60 kg example gives 1.549 m² by hand, the paper says 1.55) |

Open-access full text exists but was not read for NIOSH 2016, Flouris 2018 (publisher refused automated download), Ioannou 2022, Bongers 2015 and Havenith 1999 (repository did not respond). Zalba 2003, Wan 2018, Zhao 2013, Feng 2018, Lu 2015, Song & Wang 2016, Gao 2010 and 2011, Bartkowiak 2017, Cramer & Jay 2016, Kenny & Jay 2013 and Mokhtari 2014/2015 are closed access; IEC 62133-2 is a paid standard.

## Table

| Reference | Year | DOI / URL | Metadata verified (Crossref, 2026-12-07) | Abstract reviewed | Full text reviewed | Access (OpenAlex, 2026-12-09) | Engineering parameter verified |
|---|---|---|---|---|---|---|---|
| niosh-2016 | 2016 | 10.26616/NIOSHPUB2016106 | yes | yes (OpenAlex) | no | open (gold) | no (abstract figures only) |
| flouris-2018 | 2018 | 10.1016/S2542-5196(18)30237-7 | yes | yes (PubMed 30526938) | no | open (gold) | no (abstract figures only) |
| ioannou-2022 | 2022 | 10.1080/23328940.2022.2030634 | yes | yes (PubMed 35655665) | no | open (bronze) | no (abstract figures only) |
| cramer-jay-2016 | 2016 | 10.1016/j.autneu.2016.03.001 | yes | yes (PubMed 26971392) | no | closed | no (abstract figures only) |
| kenny-jay-2013 | 2013 | 10.1002/cphy.c130011 | yes | yes (PubMed 24265242) | no | closed | no (abstract figures only) |
| havenith-1999 | 1999 | 10.1016/S0003-4878(99)00051-4 | yes | no | no | open (green) | no |
| dubois-1916 | 1916 | 10.1001/archinte.1916.00080130010002 | yes | yes | **yes** (AI-read; lead to check) | open (green) | yes: formula constants and worked example reproduced by hand |
| mokhtari-2014 | 2014 | 10.1080/00405000.2014.895088 | yes | yes (OpenAlex) | no | closed | no (abstract figures only) |
| bongers-2015 | 2015 | 10.1136/bjsports-2013-092928 | yes | yes (PubMed 24747298) | no | open (bronze) | no (abstract figures only) |
| gao-2010 | 2010 | 10.1080/00140130903581649 | yes | yes (PubMed 20432090) | no | closed | no (abstract figures only) |
| gao-2011 | 2011 | 10.1007/s00421-010-1748-4 | yes | yes (PubMed 21127896) | no | closed | no (abstract figures only) |
| mokhtari-2015 | 2015 | 10.1080/00405000.2014.959800 | yes | yes (OpenAlex) | no | closed | no (abstract figures only) |
| zalba-2003 | 2003 | 10.1016/S1359-4311(02)00192-8 | yes | no | no | closed | no |
| lu-2015 | 2015 | 10.1016/j.jtherbio.2015.07.002 | yes | yes (PubMed 26267508) | no | closed | no (abstract figures only) |
| song-wang-2016 | 2016 | 10.1080/00140139.2015.1105305 | yes | yes (PubMed 26457872) | no | closed | no (abstract figures only) |
| wan-2018 | 2018 | 10.1016/j.ijheatmasstransfer.2018.05.155 | yes | no | no | closed | no |
| zhao-2013 | 2013 | 10.1016/j.ergon.2013.01.001 | yes | no | no | closed | no |
| bartkowiak-2017 | 2017 | 10.1016/j.apergo.2016.06.009 | yes | yes (PubMed 27633212) | no | closed | no (abstract figures only) |
| hong-2019 | 2019 | 10.1126/sciadv.aaw0536 | yes | yes | **yes** (AI-read; lead to check) | open (gold) | transcribed from full text; not used in a model |
| dabrowska-2025 | 2025 | 10.3390/ma18030633 | yes | yes | **yes** (AI-read; lead to check) | open (gold) | transcribed from full text; not used in a model |
| feng-2018 | 2018 | 10.1016/j.ensm.2017.05.013 | yes | no | no | closed | no |
| iec-62133-2 | 2017 | https://webstore.iec.ch/en/publication/32662 | yes | no | no | n/a (standard; paid) | no |
## What the three full texts change

- **Thermoelectric ratings are not garment performance.** Dąbrowska et al. measured at most 1.39 W of cold-side heat flow from a module its maker rates at 76.5 W (under 2 %), at 35 °C with a textile layer and a passive heat sink. Measured heat flux was 190–260 W/m² for all six modules. Any thermoelectric concept must be sized from measured, garment-like data, not datasheet Q_max.
- **Hong et al.'s COP 1.7 is at a resting heat load.** It was measured on a heater at 87 W/m² with ambient at most 36 °C, on a 25 cm² device. It is not evidence for heavy work in extreme heat.
- **Body surface area.** If the energy balance needs body area, the DuBois formula's stated accuracy is about ±1.5 % on average (±5 % at most), from nine subjects.

These are observations about sources, not design decisions. No concept score or architecture was changed.
