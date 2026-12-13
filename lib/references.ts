// Research references whose bibliographic metadata was confirmed against Crossref
// (or the publisher's page) on 2026-12-07. Key findings, methodology, parameters and
// conditions stay blank until someone reads the source. Notes from abstracts and the
// few full texts read so far are in ABSTRACT_REVIEWS below, each labelled with what was
// read. "Relevance" says why the source is a candidate to read; it is not a finding.

import type { ResearchRecord } from "./types.ts";

const CROSSREF = "Bibliographic metadata (title, authors, venue, year, DOI) confirmed via Crossref on 2026-12-07. Content not yet read or reviewed.";

const ref = (id: string, topic: string, title: string, authors: string, published: string, doi: string, relevance: string, verifiedNote = CROSSREF): ResearchRecord => ({
  id, topic, title, authors, published, doiOrUrl: doi, keyFindings: "", limitations: "", relevance,
  methodology: "", parameters: "", conditions: "", status: "to-review", metadataVerified: true, verifiedNote,
});

export const VERIFIED_REFERENCES: ResearchRecord[] = [
  ref("res-niosh-2016", "Occupational heat exposure",
    "Criteria for a recommended standard: occupational exposure to heat and hot environments - revised criteria 2016",
    "National Institute for Occupational Safety and Health (NIOSH)", "2016 (DHHS (NIOSH) Publication No. 2016-106)", "10.26616/NIOSHPUB2016106",
    "Candidate authority for occupational heat-stress terminology, exposure assessment and worker protection context. Not a design target unless the brief adopts it."),
  ref("res-flouris-2018", "Occupational heat exposure",
    "Workers' health and productivity under occupational heat strain: a systematic review and meta-analysis",
    "Andreas D. Flouris; Petros C. Dinas; Leonidas G. Ioannou; Lars Nybo; George Havenith; Glen P. Kenny; Tord Kjellstrom", "2018-12 (The Lancet Planetary Health 2(12), e521–e531)", "10.1016/S2542-5196(18)30237-7",
    "Candidate source for the problem statement: the health and productivity case for worker cooling."),
  ref("res-ioannou-2022", "Occupational heat exposure",
    "Occupational heat strain in outdoor workers: A comprehensive review and meta-analysis",
    "Leonidas G. Ioannou; Josh Foster; Nathan B. Morris; Jacob F. Piil; George Havenith; Igor B. Mekjavic; Glen P. Kenny; Lars Nybo; Andreas D. Flouris", "2022 (Temperature 9(1), 67–102)", "10.1080/23328940.2022.2030634",
    "Candidate source for outdoor-worker heat strain context."),
  ref("res-cramer-jay-2016", "Human thermal regulation",
    "Biophysical aspects of human thermoregulation during heat stress",
    "Matthew N. Cramer; Ollie Jay", "2016-04 (Autonomic Neuroscience 196, 3–13)", "10.1016/j.autneu.2016.03.001",
    "Candidate source for the heat-balance terms (metabolic heat, work, convection, radiation, evaporation) used in the cooling-demand model."),
  ref("res-kenny-jay-2013", "Human thermal regulation",
    "Thermometry, Calorimetry, and Mean Body Temperature during Heat Stress",
    "Glen P. Kenny; Ollie Jay", "2013 (Comprehensive Physiology 3(4), 1689–1719)", "10.1002/cphy.c130011",
    "Candidate source for how body heat storage and heat loss are measured, relevant to any future verification protocol."),
  ref("res-havenith-1999", "Human thermal regulation",
    "Heat balance when wearing protective clothing",
    "G. Havenith", "1999-07 (The Annals of Occupational Hygiene 43(5), 289–296)", "10.1016/S0003-4878(99)00051-4",
    "Candidate source for how clothing insulation and vapour resistance limit heat loss, relevant to the garment layers."),
  ref("res-dubois-1916", "Human thermal regulation",
    "Clinical calorimetry. Tenth paper: a formula to estimate the approximate surface area if height and weight be known",
    "D. Du Bois; E. F. Du Bois", "1916-06 (Archives of Internal Medicine XVII(6_2), 863)", "10.1001/archinte.1916.00080130010002",
    "Source of the body surface area formula used when the energy balance needs body area.",
    "Crossref record confirmed on 2026-12-07 (Crossref lists only the series title \"CLINICAL CALORIMETRY\"; the full title was taken from the paper itself)."),
  ref("res-mokhtari-2014", "Wearable thermal management",
    "Personal cooling garments: a review",
    "Motahareh Mokhtari Yazdi; Mohammad Sheikhzadeh", "2014 (The Journal of The Textile Institute 105(12), 1231–1250)", "10.1080/00405000.2014.895088",
    "Candidate overview of personal cooling garment types for the concept comparison."),
  ref("res-bongers-2015", "Wearable thermal management",
    "Precooling and percooling (cooling during exercise) both improve performance in the heat: a meta-analytical review",
    "Coen C. W. G. Bongers; Dick H. J. Thijssen; Matthijs T. W. Veltmeijer; Maria T. E. Hopman; Thijs M. H. Eijsvogels", "2015 (British Journal of Sports Medicine 49(6), 377–384; online 2014)", "10.1136/bjsports-2013-092928",
    "Candidate evidence on cooling during activity. Sports context; check transferability to occupational use."),
  ref("res-gao-2010", "Phase-change materials",
    "Cooling vests with phase change material packs: the effects of temperature gradient, mass and covering area",
    "Chuansi Gao; Kalev Kuklane; Ingvar Holmér", "2010 (Ergonomics 53(5), 716–723)", "10.1080/00140130903581649",
    "Candidate source for how PCM mass, melting temperature gradient and covered area affect cooling, relevant to the storage-duration model."),
  ref("res-gao-2011", "Phase-change materials",
    "Cooling vests with phase change materials: the effects of melting temperature on heat strain alleviation in an extremely hot environment",
    "Chuansi Gao; Kalev Kuklane; Ingvar Holmér", "2011 (European Journal of Applied Physiology 111(6), 1207–1216; online 2010)", "10.1007/s00421-010-1748-4",
    "Candidate source for PCM melting-temperature selection in hot environments."),
  ref("res-mokhtari-2015", "Phase-change materials",
    "Modeling the heat transfer in a PCM cooling vest",
    "M. Mokhtari Yazdi; M. Sheikhzadeh; S. Borhani", "2015 (The Journal of The Textile Institute 106(9), 1003–1012; online 2014)", "10.1080/00405000.2014.959800",
    "Candidate source for modelling approach and assumptions for a PCM vest."),
  ref("res-zalba-2003", "Phase-change materials",
    "Review on thermal energy storage with phase change: materials, heat transfer analysis and applications",
    "Belén Zalba; José Ma Marín; Luisa F. Cabeza; Harald Mehling", "2003-02 (Applied Thermal Engineering 23(3), 251–283)", "10.1016/S1359-4311(02)00192-8",
    "Candidate source for PCM material classes and property data needed by the storage calculation. Use the properties of the specific product chosen, not review averages."),
  ref("res-lu-2015", "Ventilation and airflow",
    "A novel personal cooling system (PCS) incorporated with phase change materials (PCMs) and ventilation fans: An investigation on its cooling efficiency",
    "Yehu Lu; Fanru Wei; Dandan Lai; Wen Shi; Faming Wang; Chuansi Gao; Guowen Song", "2015-08 (Journal of Thermal Biology 52, 137–146)", "10.1016/j.jtherbio.2015.07.002",
    "Candidate evidence for a hybrid PCM and fan architecture (Concept F)."),
  ref("res-song-wang-2016", "Ventilation and airflow",
    "The hybrid personal cooling system (PCS) could effectively reduce the heat strain while exercising in a hot and moderate humid environment",
    "Wenfang Song; Faming Wang", "2016 (Ergonomics 59(8), 1009–1018; online 2015)", "10.1080/00140139.2015.1105305",
    "Candidate evidence for a hybrid cooling system under hot, moderately humid conditions."),
  ref("res-wan-2018", "Ventilation and airflow",
    "Numerical analysis of cooling effect of hybrid cooling clothing incorporated with phase change material (PCM) packs and air ventilation fans",
    "Xianfu Wan; Faming Wang; Udayraj", "2018-11 (International Journal of Heat and Mass Transfer 126, 636–648)", "10.1016/j.ijheatmasstransfer.2018.05.155",
    "Candidate numerical model of a PCM and fan hybrid; compare its assumptions with the BREEZE first-order models."),
  ref("res-zhao-2013", "Ventilation and airflow",
    "A study on local cooling of garments with ventilation fans and openings placed at different torso sites",
    "Mengmeng Zhao; Chuansi Gao; Faming Wang; Kalev Kuklane; Ingvar Holmér; Jun Li", "2013-05 (International Journal of Industrial Ergonomics 43(3), 232–237)", "10.1016/j.ergon.2013.01.001",
    "Candidate source for fan and opening placement on the torso (Concept A)."),
  ref("res-bartkowiak-2017", "Liquid circulation cooling",
    "Assessment of an active liquid cooling garment intended for use in a hot environment",
    "Grazyna Bartkowiak; Anna Dabrowska; Anna Marszalek", "2017-01 (Applied Ergonomics 58, 182–189)", "10.1016/j.apergo.2016.06.009",
    "Candidate evidence for a liquid cooling garment (Concept D) and how it was assessed."),
  ref("res-hong-2019", "Thermoelectric cooling",
    "Wearable thermoelectrics for personalized thermoregulation",
    "Sahngki Hong; Yue Gu; Joon Kyo Seo; Joseph Wang; Ping Liu; Y. Shirley Meng; Sheng Xu; Renkun Chen", "2019-05 (Science Advances 5(5), eaaw0536)", "10.1126/sciadv.aaw0536",
    "Candidate evidence for wearable thermoelectric cooling (Concept E), including hot-side heat rejection."),
  ref("res-dabrowska-2025", "Thermoelectric cooling",
    "A Performance Evaluation of Flexible Thermoelectric Modules for Application in a Cooling Garment",
    "Anna Dąbrowska; Monika Kobus; Łukasz Starzak; Bartosz Pękosławski; Paulina Łataś", "2025-01 (Materials 18(3), 633)", "10.3390/ma18030633",
    "Candidate recent evidence on flexible thermoelectric modules for garments."),
  ref("res-feng-2018", "Electrical and thermal safety",
    "Thermal runaway mechanism of lithium ion battery for electric vehicles: A review",
    "Xuning Feng; Minggao Ouyang; Xiang Liu; Languang Lu; Yong Xia; Xiangming He", "2018-01 (Energy Storage Materials 10, 246–267)", "10.1016/j.ensm.2017.05.013",
    "Candidate source for lithium-ion thermal runaway mechanisms behind the battery hazards in the FMEA. Vehicle-scale; check transferability to small wearable packs."),
  ref("res-iec-62133-2", "Standards and regulations",
    "IEC 62133-2:2017 (lithium systems, portable sealed secondary cells and batteries; confirm the full title from the IEC page)",
    "International Electrotechnical Commission (IEC)", "2017", "https://webstore.iec.ch/en/publication/32662",
    "Candidate standard for battery-pack safety. Recorded for awareness only: no compliance is claimed, and buying certified cells or packs is the realistic route.",
    "Webstore page title confirmed on 2026-12-07 (\"IEC 62133-2:2017 | IEC\"). Standard text not purchased or read; check whether an amendment or newer edition applies."),
];

/**
 * Reading notes. Most come from abstracts (PubMed, read 2026-12-08; OpenAlex, read
 * 2026-12-09): methods and numbers are as the abstract states them and may omit
 * conditions. Entries with fullText: true were read in full text on 2026-12-09 by the AI
 * assistant and still need the project lead's check. Records with nothing readable are
 * not listed.
 */
export interface AbstractReview {
  /** PubMed ID when the notes come from the PubMed abstract. */
  pmid?: string;
  /** What was read, when and from where, when not a PubMed abstract. Must say "Full text not reviewed" unless the full text was read. */
  basis?: string;
  /** True only when the full text (not just the abstract) was read. */
  fullText?: boolean;
  keyFindings: string; methodology: string; conditions: string; parameters: string; limitations: string;
}

const ABSTRACT = (pmid: string) => `From the PubMed abstract (PMID ${pmid}), read 2026-12-08. Full text not reviewed.`;
const OPENALEX = (work: string) => `From the abstract in the OpenAlex record (${work}), read 2026-12-09. Full text not reviewed.`;
const FULLTEXT = (where: string, read: string) => `Full text read 2026-12-09 by the AI assistant (${where}); ${read}. Not yet checked by the project lead.`;

export const ABSTRACT_REVIEWS: Record<string, AbstractReview> = {
  "res-flouris-2018": {
    pmid: "30526938",
    keyFindings: "111 studies (30 countries, more than 40 occupations) analysed. Working one shift under heat stress (WBGT above 22.0 or 24.8 °C depending on work intensity) made occupational heat strain 4.01 times more likely (95% CI 2.45–6.58) than thermoneutral work and raised core temperature by 0.7 °C (0.4–1.0). 35% (31–39) of workers experienced heat strain during or at the end of a shift under heat stress; 30% (21–39) reported productivity losses; 15% (11–19) of those regularly working under heat stress had kidney disease or acute kidney injury.",
    methodology: "Systematic review and six random-effects meta-analyses (PRISMA; PROSPERO CRD42017083271). Studies using simulations or models instead of measurements were excluded.",
    conditions: "Field and laboratory studies across labour environments; heat stress defined with international health and safety guidelines and standards.",
    parameters: "WBGT thresholds 22.0 / 24.8 °C (by work intensity); core temperature rise 0.7 °C; odds ratio 4.01.",
    limitations: "Abstract reports large heterogeneity; GRADE confidence moderate for most results and very low for average core temperature and urine specific gravity (industry-funded studies).",
  },
  "res-ioannou-2022": {
    pmid: "35655665",
    keyFindings: "Meta-analysis of 38 field studies (2,409 outdoor workers, 41 jobs, 21 countries): occupational heat stress was associated with higher core (r = 0.44) and skin (r = 0.44) temperature, heart rate (r = 0.38) and urine specific gravity (r = 0.13), and lower capacity for manual labour (r = −0.82). Lists ventilated garments among complementary protective measures.",
    methodology: "Comprehensive review with meta-analysis of published field data, plus projections of work capacity and metabolic rate for 2030.",
    conditions: "Outdoor work in field settings.",
    parameters: "Correlation coefficients as listed; all p < 0.05 per the abstract.",
    limitations: "Correlational field data; projections depend on climate scenarios.",
  },
  "res-cramer-jay-2016": {
    pmid: "26971392",
    keyFindings: "Review: dry (mainly convection and radiation) and evaporative heat loss are ultimately governed by the properties of the skin and the environment; the cumulative imbalance between heat production and dissipation is stored as body heat, and the resulting core temperature change depends on body mass, surface area and tissue composition (thermal inertia).",
    methodology: "Narrative review of human energy exchange principles.",
    conditions: "Exercise and environmental heat stress.",
    parameters: "None quantified in the abstract.",
    limitations: "Review; no new data.",
  },
  "res-kenny-jay-2013": {
    pmid: "24265242",
    keyFindings: "Review: concurrent measurement of total heat produced and total heat dissipated (calorimetry) is generally accepted as the most accurate way to obtain the change in body heat content; thermometry is often used when calorimetry is unavailable.",
    methodology: "Review of heat exchange, thermometry and calorimetry.",
    conditions: "Progressive increases in environmental heat load and metabolic rate during exercise.",
    parameters: "None quantified in the abstract.",
    limitations: "Review; relevant mainly to how any future cooling performance would be measured.",
  },
  "res-bongers-2015": {
    pmid: "24747298",
    keyFindings: "28 trials (20 precooling, 8 percooling) in the heat (> 30 °C): cooling improved exercise performance by 6.7 ± 0.9% overall; percooling +9.9 ± 1.9%. For percooling, the ice vest was the most effective technique (p = 0.02). Core temperature was comparable between conditions in percooling studies.",
    methodology: "Meta-analysis of controlled trials up to May 2013.",
    conditions: "Exercise in the heat (> 30 °C); male participants only.",
    parameters: "Effect sizes 0.40–0.44; finishing core temperature 38.9 vs 39.1 °C (precooling).",
    limitations: "Men only; sports exercise, not occupational shifts; performance outcome rather than heat-strain safety.",
  },
  "res-gao-2010": {
    pmid: "20432090",
    keyFindings: "On a thermal manikin, the PCM vest cooling rate rose with the temperature gradient between manikin and PCM melting temperature; a gradient greater than 6 °C is suggested in hot climates. At equal gradient, cooling rate was mainly set by covering area; duration depended on PCM mass and latent heat.",
    methodology: "Thermal manikin in a climatic chamber.",
    conditions: "PCM melting temperatures 24, 28 and 32 °C; manikin temperatures 34 and 38 °C; varied mass and covering area.",
    parameters: "Recommended temperature gradient > 6 °C.",
    limitations: "Manikin, not human subjects.",
  },
  "res-gao-2011": {
    pmid: "21127896",
    keyFindings: "PCM vests at 24 °C cooled torso and mean skin temperature more than at 28 °C and reduced peak core temperature during recovery, but neither vest significantly reduced the core temperature rise during exercise. Authors suggest lower melting temperatures (for example 15 °C) and larger covering area.",
    methodology: "Human trials, three groups (24 °C vest, 28 °C vest, no vest) in fire-fighting clothing and equipment.",
    conditions: "Treadmill walking at 5 km/h; air 55 °C, 30% RH, vapour pressure 4,725 Pa, air velocity 0.4 m/s.",
    parameters: "PCM melting temperatures 24 and 28 °C.",
    limitations: "Small trial under one extreme condition; protective clothing limits transfer to other garments.",
  },
  "res-lu-2015": {
    pmid: "26267508",
    keyFindings: "Hybrid fan-and-PCM system on a sweating manikin: PCMs added 54–78 min of cooling in hot-humid and 19–39 min in hot-dry conditions; fans greatly increased evaporative heat loss; the hybrid gave continuous cooling over the 3 h test with average whole-body cooling rates of about 111 W (hot-humid) and 315 W (hot-dry).",
    methodology: "Sweating manikin; four scenarios (fans off, fans on, PCM with fans off, PCM with fans on).",
    conditions: "Hot humid 34 °C, 75% RH; hot dry 34 °C, 28% RH; 3 h tests.",
    parameters: "Cooling rates ≈ 111 W and ≈ 315 W; PCM durations 54–78 min and 19–39 min.",
    limitations: "Manikin results; air temperature 34 °C only.",
  },
  "res-song-wang-2016": {
    pmid: "26457872",
    keyFindings: "With the hybrid personal cooling system, core temperature, mean skin temperature, heart rate and physiological strain index were significantly lower than without cooling during exercise and recovery (p < 0.05), with better subjective perception.",
    methodology: "Human trials, 8 subjects, cooling versus control.",
    conditions: "Air 36 ± 0.5 °C, RH 59 ± 5%, exercise then recovery.",
    parameters: "None quantified in the abstract beyond significance.",
    limitations: "Small sample; sports exercise context.",
  },
  "res-bartkowiak-2017": {
    pmid: "27633212",
    keyFindings: "Active liquid cooling garment with tube system, under-clothing microclimate sensor and portable cooling unit that controls liquid temperature from the microclimate reading. Volunteer tests showed benefits for mean weighted skin temperature, microclimate and subjective assessments, and confirmed the control system worked as intended.",
    methodology: "Design description and volunteer tests in a climatic chamber.",
    conditions: "30 °C, 40% RH, air movement 0.4 m/s.",
    parameters: "None quantified in the abstract.",
    limitations: "Moderate test conditions (30 °C); abstract gives no cooling power, mass or runtime.",
  },
  "res-hong-2019": {
    fullText: true,
    basis: FULLTEXT("Europe PMC full text, PMC6524982", "results and discussion, figures 1–4 and materials and methods read; supplementary material not read"),
    keyFindings: "A 5 cm × 5 cm flexible thermoelectric device (Bi-Te pillars 1 × 1 × 5 mm, 3 mm gap, between two stretchable Ecoflex/AlN sheets with a 4 mm air gap) cooled the surface beneath it by 7.3 °C at 140 mA with only natural convection and radiation, sustained for about 8 h; with 5 km/h wind the maximum cooling was more than 13 °C. Measured COP 1.7 at 7 °C cooling (7.6 for heating). The low device thermal conductance (32 W m⁻² K⁻¹) is what allows active cooling without a heat sink.",
    methodology: "Device fabrication; bench characterisation on a thin-film heater at a fixed 87 W/m² (simulated resting metabolic heat flux) with currents from −60 to 140 mA; finite element simulation; a PID-controlled thermoregulation demonstration on a 1.2 cm PDMS skin phantom in a temperature-controlled chamber; power generation on a wearer's arm.",
    conditions: "Heater flux 87 W/m²; natural convection (h_air about 10 W m⁻² K⁻¹) or 5 km/h wind (about 20 W m⁻² K⁻¹); thermoregulation ambient 19–33 °C (natural) and 15–36 °C (wind); indoor 22 °C for the on-skin generation tests.",
    parameters: "G_TED 32 W m⁻² K⁻¹; Seebeck 196 µV/K per pillar; resistance 7.9 Ω; device ZT 0.71; areal mass 0.56 g/cm²; thickness 6 mm; ΔT 7.3 °C at 140 mA; COP 1.7 (cooling); about 8 h sustained.",
    limitations: "Bench test on a heater and skin phantom, not a human cooling trial; heat load 87 W/m² is a resting value, far below heavy work; ambient no higher than 36 °C; a 25 cm² device, not a garment; the paper's whole-body figure (about 90 W electrical for 150 W metabolic heat over 1.8 m²) is an extrapolation, not a measurement.",
  },
  "res-dabrowska-2025": {
    fullText: true,
    basis: FULLTEXT("MDPI open-access PDF, CC BY", "sections 2 (materials and methods), 3 (results, tables 2–3) and 5 (conclusions) read; discussion read in part"),
    keyFindings: "Six flexible TEGway thermoelectric modules were tested on a heated-plate 'skin model' under isothermal conditions with a fabric layer and a superabsorbent heat sink. Best module (169, 85 × 68 × 6 mm): maximum cold-side heat flow 1.39 ± 0.07 W at 0.26 A and 0.344 W electrical input (COP 4.0 ± 0.3). Measured heat flux was only 19–26 mW/cm² (190–260 W/m²) for all modules. The same module is rated by its maker at 76.5 W maximum cold-side heat flow (at the rated 6 A and ΔT = 0): the measured maximum is under 2 % of the rating. COP fell with rising current, and a 0.05 A change altered COP significantly.",
    methodology: "Laboratory comparison: current and voltage at the module leads, plate heating power as the cold-side heat flow; heat flow and power fitted with second-order polynomials of current to locate the maximum; standard uncertainties reported.",
    conditions: "Ambient and plate 35 °C (isothermal), 40 % RH, air speed 1 m/s, WEISS WK11 340 microclimate chamber; multi-shield fabric (0.016 m²·K/W) between plate and module; heat sink of superabsorbent non-woven fabric.",
    parameters: "Module 169: Q_m 1.39 W, I_m 0.26 A, P_e 0.344 W, q 24 mW/cm², COP 4.0; maker's rating Q_c 76.5 W, 6 A, 22 V, 132 W (ΔT = 0). Table 3 of the paper lists all six modules.",
    limitations: "Isothermal plate (no skin-to-ambient gradient), one ambient condition, passive textile heat sink; no human participants; modules from one manufacturer.",
  },
  "res-dubois-1916": {
    fullText: true,
    basis: FULLTEXT("public-domain scan via the Internet Archive, linked from OpenAlex", "all nine pages read"),
    keyFindings: "Height–weight formula for body surface area: A = W^0.425 × H^0.725 × 71.84, with A in cm², W in kg and H in cm (log A = 0.425 log W + 0.725 log H + 1.8564). Worked example in the paper: 150 cm and 60 kg give about 1.55 m² (checked by hand: 1.549 m²). Stated error for the linear and height–weight formulas: maximum ±5 %, average ±1.5 %; Meeh's weight-only formula overestimates by about 15 % on average.",
    methodology: "Exponents and constant fitted to subjects whose surface area had been measured directly (the paper's nine laboratory subjects), choosing the exponents that minimised the spread of the constant C.",
    conditions: "Adult subjects measured in the Sage calorimeter laboratory; heights in cm, weights in kg.",
    parameters: "Exponents 0.425 (weight) and 0.725 (height); constant 71.84 (A in cm²).",
    limitations: "Fitted to a very small sample (nine subjects); the authors say maximum errors apply to people of unusual body shape.",
  },
  "res-mokhtari-2014": {
    basis: OPENALEX("W2145509831"),
    keyFindings: "Review covering human thermoregulation in relation to cooling garments, a classification of personal cooling garments, their testing procedures and the parameters affecting cooling-garment efficiency. The abstract reports no numerical results.",
    methodology: "Literature review.",
    conditions: "Not stated in the abstract.",
    parameters: "None given in the abstract.",
    limitations: "Abstract only; the classification and test methods themselves have not been read.",
  },
  "res-mokhtari-2015": {
    basis: OPENALEX("W2156211005"),
    keyFindings: "Finite element model (ANSYS) of the body–garment–environment system for a PCM cooling vest. The model predicted that PCM heat absorption lowers skin temperature by at least 2.6 °C; average heat absorption by the PCM bags was 215.4 W/m² at the start and 128.7 W/m² within one hour. The authors report good agreement with subjective tests.",
    methodology: "Finite element thermal analysis in ANSYS, compared with subjective (human) tests.",
    conditions: "Not stated in the abstract.",
    parameters: "Skin temperature reduction at least 2.6 °C; PCM heat absorption 215.4 W/m² (start) and 128.7 W/m² (about 1 h).",
    limitations: "Abstract only; ambient conditions, PCM type and the validation data are not stated in it.",
  },
  "res-niosh-2016": {
    basis: OPENALEX("W4233025275"),
    keyFindings: "Revised (2016) NIOSH criteria document for occupational exposure to heat and hot environments, updating the 1972 and 1986 versions. Covers heat-related illnesses (heat stroke, heat exhaustion, heat syncope, heat cramps, heat rash), risk factors, physiological responses to heat, effects of clothing on heat exchange, and recommendations for control and prevention. Notes heat also raises injury risk (sweaty palms, fogged safety glasses, dizziness).",
    methodology: "Criteria document: critical review of scientific and technical information.",
    conditions: "Occupational exposure in the United States.",
    parameters: "None given in the abstract; the recommended exposure limits are in the full document and have not been read.",
    limitations: "Abstract only. A recommendation to regulators, not a regulation; not a design target unless the brief adopts it.",
  },
};

/** References with abstract notes merged in (used by the seed). */
export const REFERENCES_WITH_ABSTRACTS: ResearchRecord[] = VERIFIED_REFERENCES.map((r) => {
  const a = ABSTRACT_REVIEWS[r.id];
  if (!a) return r;
  const note = a.basis ?? ABSTRACT(a.pmid ?? "unknown");
  return { ...r, keyFindings: a.keyFindings, methodology: a.methodology, conditions: a.conditions, parameters: a.parameters, limitations: a.limitations, verifiedNote: `${r.verifiedNote.replace(" Content not yet read or reviewed.", "")} ${note}` };
});
