# Commercial benchmark: method and matrix

Status: **six products verified from manufacturer pages: the two organizer-named products on 2026-12-08, and one product in each of the four other categories on 2026-12-09.** These are single examples, not a market survey. Each cell may be filled only from the manufacturer's datasheet or product page, with the URL and the date checked. Write "not stated" when the manufacturer does not publish a value. Never estimate.

## Products to research

Personal cooling products named in the project plan: CompCooler systems, TacMed / RINI personal cooling systems, phase-change cooling vests, industrial ventilation (fan) jackets, liquid-cooled garments and thermoelectric wearables. Pick specific models, then record the model name and the manufacturer page.

## Comparison rules

1. Record the test conditions behind every cooling-capacity figure: ambient temperature, humidity, airflow, skin or manikin temperature, test standard or method. Figures measured under different conditions are not comparable; say so in the row instead of ranking them.
2. Separate heat removed from the wearer from the heat a device moves from the environment.
3. Record electrical input and battery capacity as stated, with units, and say whether runtime is the manufacturer's claim or an independent test.
4. Prices are the list price on a dated page, in the stated currency, without conversion.
5. A row backs a claim in the design document only if every cell it relies on has a source.

## Matrix

The organizer's public rules page names these two products as "the bar to beat", quoting the makers' figures (checked by the organizer on 29 September 2026). Both rows below were re-read from the manufacturers' own product data on 2026-12-08.

| Field | CompCooler Racing Driver Liquid Cooling Unit PRO (model COMP-RALU-12400-PRO) | TacMed / RINI Personal Cooling System Vest (PCS) |
|---|---|---|
| Manufacturer | CompCooler | RINI Technologies, sold by TacMed Solutions |
| Principle | Vapour-compression chiller (R134a, miniature rotary compressor) cools anti-freeze liquid; pump circulates it through a tubing-lined garment | "Patented vapor compression technology" chills water circulated through a cooling vest worn against the skin |
| Cooling capacity and conditions | 400 W at 40 °C ambient; 500 W maximum (datasheet). Elsewhere on the same page: "400-500W" | Not stated. Vest cooling temperature 72 °F (22 °C) |
| Electrical input | Max power consumption 300 W; 12–16 V DC; operating current 10–20 A, max 25 A at 12 V | 50–100 W, "varies with ambient temperature" |
| Battery | None included: vehicle 12–16 V DC, a rechargeable battery or a 110–220 V AC adapter | BB-2590/U (3.1 lb) or 12 V DC source |
| Stated runtime | "Predicated on power source"; not stated | 2–4 h per BB-2590/U |
| Mass | 9.5 kg (21 lb) chiller unit | 4 lb (1.8 kg) system plus 3.1 lb (1.4 kg) battery |
| Size | 347 × 180 × 267 mm | 2.7 × 5.2 × 6.7 in |
| Operating conditions | Max ambient 65 °C (150 °F); vehicle-mounted on a base in a ventilated area | Max ambient 140 °F (60 °C) |
| Other data | Pump 5 L/min, 5 m lift; two 110 CFM fans; 1/4 in ID tubing; 70 dBA max; set point −9 to 30 °C ±1 °C | — |
| Maintenance | Not stated on the product page | Not stated on the product page |
| Safety features | Not stated on the product page | Not stated on the product page |
| Price | US$2,899 (store listing, 2026-12-08) | Not listed (store shows no price) |
| Source | compcooler.shop, product "compcooler-racing-driver-cooling-unit-pro-400w-cooling-capacity-12-24v-dc" | tacmedsolutions.com/products/personal-cooling-system-pcs-1 |
| Checked on | 2026-12-08 | 2026-12-08 |

### Notes on comparing these two

- They are not comparable on cooling power: CompCooler states chiller capacity at 40 °C ambient; RINI states no capacity, only electrical draw. Neither states the heat actually removed from the wearer.
- CompCooler is vehicle-mounted (9.5 kg, vehicle power); the PCS is body-worn (about 3.2 kg with battery). A wearable BREEZE design is closer to the PCS use case.
- CompCooler's page is internally inconsistent: set-point range given as −9 to 30 °C and as 2 to 30 °C; the description mentions a 24 V compressor while the supply is 12–16 V DC (the datasheet lists 24 V for the compressor, fans and pump, implying internal conversion). Figures are recorded as stated.
- Dividing 400 W by 300 W gives 1.33, but the two figures are not stated at the same operating point (rated capacity versus maximum consumption), so this is **not** a measured COP.

### Other categories (checked 2026-12-09)

One example per category, read on the manufacturer's own page. Retailer listings were found for several of these and were **not** used; where they disagree with the manufacturer, the manufacturer value is recorded.

| Field | Makita DFJ214 Hi-Vis fan jacket | Ergodyne Chill-Its 6225 / 6215 Premium FR phase-change vest | Polar Products Cool Flow Fitted vest system (CFF-9-S) | Sony REON POCKET 6 (RNPK-6T) |
|---|---|---|---|---|
| Category | Industrial ventilation (fan) jacket | Phase-change (PCM) vest | Liquid-cooled garment (ice-water circulation) | Thermoelectric wearable (neck-worn) |
| Principle | Two brushless flat fans blow ambient air under the jacket | PCM packs worn against the torso; "no airflow required" | Pump circulates ice water from a cooler through tubing in the vest | Sony "Wearable Thermo Device" cooling the back of the neck; the element type is not stated on the pages read |
| Cooling capacity and conditions | Not stated. Airflow "2.1 m³/min max" | Not stated. Phase-change temperature 64 °F (18 °C) | Not stated. "Digital Temperature Flow Control", levels 1–4 | Not stated (no watts published) |
| Electrical input | 18 V LXT battery via adaptor (page lists both CXT and LXT adaptors) | None (passive) | AC power adapter with grounded cord; pump power not stated | 3.7 V built-in Li-ion; 5 V USB when charging |
| Battery | Makita LXT 1.5–6.0 Ah, sold separately | None | None (mains powered) | Built-in Li-ion; capacity not stated |
| Stated runtime | Continuous use with 18 V 6.0 Ah: Hi 13.5 h, Med 24.5 h, Lo 33 h | "Up to 4 hours" (conditions not stated) | Customer-reported, not a rating: 2–3 h per ice change (9-quart cooler), 4–5 h (16-quart) | COOL mode, wearer still at 30 °C room: Level 1 about 10 h, Level 5 about 3 h; pauses after about 15 h continuous |
| Mass | Net weight 0.54 kg (what it includes is not stated) | Not stated by the manufacturer | Vest 16 oz (0.45 kg) with water in the lines; cooler mass not stated | About 125 g unit only; about 165 g with neckband |
| Operating conditions | Not stated | "Hot indoor + outdoor environments (no airflow required)"; worn as outer layer or under PPE | Not stated; tethered to a cooler and mains power | 5 to 40 °C |
| Other data | Four airflow settings; fans removed for washing | Activation in ice water 5–10 min across the four PCM vests in the selection chart (freezer and refrigerator times differ by model); vest fabric to ASTM F1506 (arc flash), as stated by Ergodyne | 9-quart cooler holds six 500 ml frozen bottles; over 50 ft of tubing | Charging about 120 min to full (80 % in about 60 min) |
| Price | Not stated (product marked discontinued) | Not stated on the manufacturer page | US$795.00 regular price (S / 9-quart variant, shown sold out) | Not stated on the help guide |
| Source | makita.co.nz/products/model/DFJ214 | ergodyne.com/product-specs/1296 and the Ergodyne cooling-vest selection tool (PDF, 2024-02) | polarproducts.com, product "cool-flow-fitted-cooling-vest-system" | helpguide.sony.net/reonpocket/rnpk6 (Specifications, Battery duration, Charging) |
| Checked on | 2026-12-09 | 2026-12-09 | 2026-12-09 | 2026-12-09 |

### Notes on these four

- **None publishes a cooling capacity in watts.** They cannot be ranked against CompCooler (400 W stated) or against each other on cooling power. Comparing them needs independent manikin data (for example ASTM F2300-type tests) from a reviewed source.
- Makita runtime is fan runtime on a battery, not cooling delivered; a fan jacket's cooling depends on ambient temperature and humidity (it relies on sweat evaporation and convection) and falls as air temperature approaches skin temperature.
- Ergodyne's selection chart text was extracted from the PDF; column alignment of the four PCM rows could not be confirmed for every value, so only values common to all four PCM vests (64 °F, the activation wording) and the 6225 page's "up to 4 hours" are recorded. Hour figures in the chart range from 2 to 4 hours across the four PCM vests.
- Polar Products' runtime is explicitly what "many customers report", not a manufacturer rating, and depends on body heat, flow setting and ice.
- Sony's REON POCKET 5 page (the model in earlier searches) returned HTTP 403 and 404 to automated reading; its successor RNPK-6T is recorded instead. Retailer figures for REON POCKET 5 were not used.
- Sony states battery duration for a wearer "staying still" at 30 °C; it is not a work-in-heat condition.

### Still not researched

A battery-powered (untethered) liquid-cooled garment from a manufacturer page, a manufacturer-stated mass for a PCM vest, and any product with an independently tested cooling capacity.

## Research opportunities

Record an opportunity only when it follows from a sourced gap in the matrix, and phrase it as a hypothesis to test, not a superiority claim.
