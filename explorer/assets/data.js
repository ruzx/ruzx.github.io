/* OrgChem Instruments Explorer — shared molecule library
   Values are typical literature/teaching values (CDCl3 for NMR, neat/film IR, 70 eV EI-MS),
   rounded for clarity. Spectra are SIMULATED from these numbers — for teaching, not reference.
   For real spectra see SDBS (AIST), NIST Chemistry WebBook, nmrdb.org.

   structure: array of tokens. A token is either plain text or {t:'text', g:'groupId'}.
   1H signals: {g, d (ppm), n (H count), mult, J:[{J (Hz), k (number of neighbours)}], note, broad?, range?}
   13C signals: {g, d, type:'C'|'CH'|'CH2'|'CH3', note}
   IR bands: {w (cm-1), i (0..1 absorbance-ish), width (cm-1), label, region}
   MS peaks: {mz, i (0..100), ion, note}
*/
window.MOLECULES = [
  {
    id: 'ethyl-acetate', name: 'Ethyl acetate', formula: 'C4H8O2', mw: 88,
    tag: 'Ester', blurb: 'The classic first spectrum: a singlet, a quartet and a triplet.',
    structure: [{t:'CH₃',g:'a'},'–C(=O)–O–',{t:'CH₂',g:'b'},'–',{t:'CH₃',g:'c'}],
    h1: [
      {g:'b', d:4.12, n:2, mult:'q', J:[{J:7.1,k:3}], note:'O–CH₂: deshielded by the ester oxygen; split by 3 neighbouring CH₃ protons → quartet.'},
      {g:'a', d:2.05, n:3, mult:'s', J:[], note:'CH₃ next to C=O: no neighbouring H on adjacent carbon → singlet. α-to-carbonyl ≈ 2.0–2.5 ppm.'},
      {g:'c', d:1.26, n:3, mult:'t', J:[{J:7.1,k:2}], note:'CH₃ of the ethyl group: split by the 2 OCH₂ protons → triplet, same J (7.1 Hz) as the quartet.'}
    ],
    c13: [
      {g:'co', d:171.1, type:'C', note:'Ester C=O (165–175 ppm). Quaternary → absent in DEPT-135.'},
      {g:'b', d:60.4, type:'CH2', note:'O–CH₂ (50–70 ppm). Points DOWN in DEPT-135.'},
      {g:'a', d:21.0, type:'CH3', note:'CH₃–C=O.'},
      {g:'c', d:14.2, type:'CH3', note:'Ethyl CH₃.'}
    ],
    ir: [
      {w:2984,i:0.35,width:30,label:'sp³ C–H stretch'},
      {w:1742,i:0.95,width:22,label:'Ester C=O stretch (1735–1750)'},
      {w:1373,i:0.45,width:16,label:'CH₃ bend'},
      {w:1241,i:0.85,width:30,label:'C–O stretch (acyl–O)'},
      {w:1047,i:0.6,width:24,label:'C–O stretch (O–alkyl)'}
    ],
    ms: [
      {mz:88,i:8,ion:'[C4H8O2]•+',note:'Molecular ion M•+.'},
      {mz:73,i:5,ion:'[M–CH3]+',note:'Loss of methyl radical (15).'},
      {mz:70,i:12,ion:'[M–H2O]•+',note:'Minor rearrangement.'},
      {mz:61,i:15,ion:'[CH3C(OH)2]+',note:'Double H-transfer rearrangement typical of ethyl esters.'},
      {mz:45,i:17,ion:'[OC2H5]+',note:'Ethoxy cation.'},
      {mz:43,i:100,ion:'[CH3C≡O]+',note:'Acylium ion from α-cleavage — base peak. Very common for methyl ketones and acetates.'},
      {mz:29,i:25,ion:'[C2H5]+',note:'Ethyl cation.'}
    ]
  },
  {
    id: 'ethanol', name: 'Ethanol', formula: 'C2H6O', mw: 46,
    tag: 'Alcohol', blurb: 'Exchangeable O–H: a broad singlet that does not couple.',
    structure: [{t:'CH₃',g:'a'},'–',{t:'CH₂',g:'b'},'–O',{t:'H',g:'c'}],
    h1: [
      {g:'b', d:3.69, n:2, mult:'q', J:[{J:7.0,k:3}], note:'CH₂–O: deshielded by oxygen (3.3–4.0 ppm). Couples to CH₃ only — fast OH exchange removes coupling to OH.'},
      {g:'c', d:2.61, n:1, mult:'br s', J:[], broad:true, note:'O–H: broad singlet, position depends on concentration/temperature (1–5 ppm). Disappears on D₂O shake.'},
      {g:'a', d:1.22, n:3, mult:'t', J:[{J:7.0,k:2}], note:'CH₃ split by CH₂ → triplet.'}
    ],
    c13: [
      {g:'b', d:58.3, type:'CH2', note:'C–O carbon.'},
      {g:'a', d:18.4, type:'CH3', note:'Methyl.'}
    ],
    ir: [
      {w:3350,i:0.9,width:260,label:'O–H stretch, H-bonded (broad, 3200–3550)'},
      {w:2975,i:0.6,width:30,label:'sp³ C–H stretch'},
      {w:2930,i:0.35,width:25,label:'sp³ C–H stretch'},
      {w:1380,i:0.3,width:20,label:'CH₃ bend'},
      {w:1088,i:0.5,width:22,label:'C–O stretch'},
      {w:1050,i:0.8,width:24,label:'C–O stretch (primary alcohol)'},
      {w:880,i:0.4,width:20,label:'C–C–O stretch'}
    ],
    ms: [
      {mz:46,i:20,ion:'[C2H6O]•+',note:'Molecular ion. Alcohols often show weak M•+.'},
      {mz:45,i:50,ion:'[M–H]+',note:'Loss of H•.'},
      {mz:31,i:100,ion:'[CH2=OH]+',note:'α-cleavage next to O: loss of CH₃•. Diagnostic for primary alcohols — base peak.'},
      {mz:29,i:25,ion:'[C2H5]+ / [CHO]+',note:''},
      {mz:27,i:22,ion:'[C2H3]+',note:''}
    ]
  },
  {
    id: '2-butanone', name: '2-Butanone (MEK)', formula: 'C4H8O', mw: 72,
    tag: 'Ketone', blurb: 'Two kinds of α-protons and a carbonyl near 210 ppm.',
    structure: [{t:'CH₃',g:'a'},'–C(=O)–',{t:'CH₂',g:'b'},'–',{t:'CH₃',g:'c'}],
    h1: [
      {g:'b', d:2.44, n:2, mult:'q', J:[{J:7.3,k:3}], note:'α-CH₂ next to C=O, split by CH₃ → quartet.'},
      {g:'a', d:2.14, n:3, mult:'s', J:[], note:'CH₃–C=O: isolated → singlet.'},
      {g:'c', d:1.06, n:3, mult:'t', J:[{J:7.3,k:2}], note:'Terminal CH₃ → triplet.'}
    ],
    c13: [
      {g:'co', d:209.3, type:'C', note:'Ketone C=O (> 200 ppm). Absent in DEPT.'},
      {g:'b', d:36.9, type:'CH2', note:'α-CH₂.'},
      {g:'a', d:29.4, type:'CH3', note:'CH₃–C=O.'},
      {g:'c', d:7.9, type:'CH3', note:'CH₃.'}
    ],
    ir: [
      {w:2980,i:0.4,width:30,label:'sp³ C–H stretch'},
      {w:1717,i:0.97,width:22,label:'Ketone C=O stretch (1705–1725)'},
      {w:1415,i:0.35,width:16,label:'CH₂ bend (α to C=O)'},
      {w:1365,i:0.45,width:16,label:'CH₃ bend'},
      {w:1170,i:0.5,width:20,label:'C–C(=O)–C stretch'}
    ],
    ms: [
      {mz:72,i:25,ion:'[C4H8O]•+',note:'Molecular ion.'},
      {mz:57,i:7,ion:'[C2H5CO]+',note:'α-cleavage, loss of CH₃• (less favoured).'},
      {mz:43,i:100,ion:'[CH3CO]+',note:'α-cleavage, loss of C₂H₅• (larger radical lost preferentially) → base peak.'},
      {mz:29,i:20,ion:'[C2H5]+',note:''},
      {mz:27,i:12,ion:'[C2H3]+',note:''}
    ]
  },
  {
    id: 'propanal', name: 'Propanal', formula: 'C3H6O', mw: 58,
    tag: 'Aldehyde', blurb: 'An aldehyde H near 10 ppm and a quartet of doublets.',
    structure: [{t:'CH₃',g:'a'},'–',{t:'CH₂',g:'b'},'–C(=O)',{t:'H',g:'c'}],
    h1: [
      {g:'c', d:9.79, n:1, mult:'t', J:[{J:1.4,k:2}], note:'Aldehyde H (9–10 ppm): strongly deshielded. Small ³J ≈ 1.4 Hz to CH₂ → narrow triplet.'},
      {g:'b', d:2.46, n:2, mult:'qd', J:[{J:7.3,k:3},{J:1.4,k:1}], note:'CH₂ coupled to CH₃ (7.3 Hz, 3 H) AND to CHO (1.4 Hz, 1 H) → quartet of doublets. Two different J values: the n+1 rule is applied once per set.'},
      {g:'a', d:1.13, n:3, mult:'t', J:[{J:7.3,k:2}], note:'CH₃ → triplet.'}
    ],
    c13: [
      {g:'c', d:202.8, type:'CH', note:'Aldehyde C=O: >200 ppm but positive in DEPT-135 (it carries an H) — distinguishes from ketones.'},
      {g:'b', d:37.3, type:'CH2', note:'α-CH₂.'},
      {g:'a', d:6.0, type:'CH3', note:'CH₃.'}
    ],
    ir: [
      {w:2980,i:0.45,width:30,label:'sp³ C–H stretch'},
      {w:2820,i:0.3,width:18,label:'Aldehyde C–H (Fermi doublet)'},
      {w:2720,i:0.3,width:18,label:'Aldehyde C–H (Fermi doublet) — diagnostic'},
      {w:1730,i:0.95,width:22,label:'Aldehyde C=O stretch (1720–1740)'},
      {w:1390,i:0.35,width:16,label:'C–H bend'},
      {w:1100,i:0.3,width:20,label:'C–C stretch'}
    ],
    ms: [
      {mz:58,i:70,ion:'[C3H6O]•+',note:'Molecular ion.'},
      {mz:57,i:25,ion:'[M–H]+',note:'Loss of aldehyde H• — typical M–1 for aldehydes.'},
      {mz:29,i:100,ion:'[CHO]+ / [C2H5]+',note:'α-cleavage either side of C=O.'},
      {mz:28,i:80,ion:'[CO]•+ / [C2H4]•+',note:''},
      {mz:27,i:40,ion:'[C2H3]+',note:''}
    ]
  },
  {
    id: 'cumene', name: 'Cumene (isopropylbenzene)', formula: 'C9H12', mw: 120,
    tag: 'Arene', blurb: 'A septet and a 6H doublet: the isopropyl fingerprint.',
    structure: [{t:'C₆H₅',g:'ar'},'–',{t:'CH',g:'b'},'(',{t:'CH₃',g:'a'},')₂'],
    h1: [
      {g:'ar', d:7.25, n:5, mult:'m', J:[], range:[7.17,7.33], note:'Aromatic H (6.5–8.5 ppm): ring current deshields. Monosubstituted ring → overlapping 5H multiplet.'},
      {g:'b', d:2.90, n:1, mult:'sept', J:[{J:6.9,k:6}], note:'Benzylic CH split by 6 equivalent CH₃ protons → septet (n+1 = 7). Outer lines are tiny (1:6:15:20:15:6:1).'},
      {g:'a', d:1.25, n:6, mult:'d', J:[{J:6.9,k:1}], note:'Two equivalent CH₃ groups (6H) split by one CH → doublet.'}
    ],
    c13: [
      {g:'ar', d:148.8, type:'C', note:'Ipso carbon (quaternary).'},
      {g:'ar', d:128.3, type:'CH', note:'meta CH (2C).'},
      {g:'ar', d:126.4, type:'CH', note:'ortho CH (2C).'},
      {g:'ar', d:125.8, type:'CH', note:'para CH.'},
      {g:'b', d:34.2, type:'CH', note:'Benzylic CH.'},
      {g:'a', d:24.0, type:'CH3', note:'2 × CH₃ (equivalent).'}
    ],
    ir: [
      {w:3085,i:0.2,width:15,label:'Aromatic sp² C–H stretch (>3000)'},
      {w:3030,i:0.25,width:15,label:'Aromatic sp² C–H stretch'},
      {w:2962,i:0.7,width:28,label:'sp³ C–H stretch'},
      {w:2870,i:0.35,width:20,label:'sp³ C–H stretch'},
      {w:1604,i:0.3,width:12,label:'Aromatic C=C ring stretch'},
      {w:1495,i:0.45,width:12,label:'Aromatic C=C ring stretch'},
      {w:1460,i:0.4,width:14,label:'CH₃ bend'},
      {w:1385,i:0.3,width:10,label:'gem-dimethyl doublet (1385/1365)'},
      {w:1365,i:0.25,width:10,label:'gem-dimethyl doublet'},
      {w:760,i:0.75,width:14,label:'Monosubstituted benzene C–H oop'},
      {w:698,i:0.85,width:14,label:'Monosubstituted benzene ring bend'}
    ],
    ms: [
      {mz:120,i:25,ion:'[C9H12]•+',note:'Molecular ion (aromatics give fairly strong M•+).'},
      {mz:105,i:100,ion:'[M–CH3]+',note:'Benzylic cleavage, loss of CH₃• → stabilised secondary benzylic cation. Base peak.'},
      {mz:91,i:8,ion:'[C7H7]+',note:'Tropylium ion — hallmark of alkylbenzenes.'},
      {mz:79,i:8,ion:'',note:''},
      {mz:77,i:10,ion:'[C6H5]+',note:'Phenyl cation.'},
      {mz:51,i:7,ion:'[C4H3]+',note:'From 77 by loss of C₂H₂.'}
    ]
  },
  {
    id: 'styrene', name: 'Styrene', formula: 'C8H8', mw: 104,
    tag: 'Alkene', blurb: 'Vinyl protons: cis, trans and geminal couplings in one picture.',
    structure: [{t:'C₆H₅',g:'ar'},'–',{t:'CH',g:'x'},'=C',{t:'H',g:'t'},{t:'H',g:'c'}],
    h1: [
      {g:'ar', d:7.33, n:5, mult:'m', J:[], range:[7.22,7.44], note:'Aromatic multiplet.'},
      {g:'x', d:6.72, n:1, mult:'dd', J:[{J:17.6,k:1},{J:10.9,k:1}], note:'Internal vinyl H: coupled trans (17.6 Hz) and cis (10.9 Hz) → doublet of doublets. ³J(trans) > ³J(cis) always.'},
      {g:'t', d:5.75, n:1, mult:'dd', J:[{J:17.6,k:1},{J:0.9,k:1}], note:'=CH₂ proton trans to Hx (so cis to the ring): large trans coupling 17.6 Hz plus tiny geminal ²J ≈ 0.9 Hz → dd.'},
      {g:'c', d:5.24, n:1, mult:'dd', J:[{J:10.9,k:1},{J:0.9,k:1}], note:'=CH₂ proton cis to Hx (trans to the ring): cis coupling 10.9 Hz plus geminal 0.9 Hz → dd. Most shielded vinyl H.'}
    ],
    c13: [
      {g:'ar', d:137.6, type:'C', note:'Ipso C.'},
      {g:'x', d:136.9, type:'CH', note:'Vinyl CH.'},
      {g:'ar', d:128.5, type:'CH', note:'Aromatic CH.'},
      {g:'ar', d:127.8, type:'CH', note:'Aromatic CH.'},
      {g:'ar', d:126.2, type:'CH', note:'Aromatic CH.'},
      {g:'t', d:113.8, type:'CH2', note:'=CH₂ — points down in DEPT-135.'}
    ],
    ir: [
      {w:3082,i:0.3,width:15,label:'=C–H stretch (>3000)'},
      {w:3026,i:0.35,width:15,label:'Aromatic C–H stretch'},
      {w:1630,i:0.35,width:12,label:'C=C stretch (vinyl)'},
      {w:1600,i:0.3,width:10,label:'Aromatic ring stretch'},
      {w:1495,i:0.45,width:12,label:'Aromatic ring stretch'},
      {w:1450,i:0.4,width:12,label:'Ring stretch'},
      {w:990,i:0.55,width:12,label:'Vinyl =C–H oop (990)'},
      {w:908,i:0.75,width:12,label:'Vinyl =CH₂ oop (910) — diagnostic pair with 990'},
      {w:776,i:0.65,width:12,label:'Monosubst. benzene oop'},
      {w:698,i:0.85,width:14,label:'Monosubst. benzene ring bend'}
    ],
    ms: [
      {mz:104,i:100,ion:'[C8H8]•+',note:'Molecular ion is the base peak — conjugated aromatics are very stable radical cations.'},
      {mz:103,i:45,ion:'[M–H]+',note:''},
      {mz:78,i:35,ion:'[C6H6]•+',note:'Loss of C₂H₂ (26).'},
      {mz:77,i:20,ion:'[C6H5]+',note:'Phenyl cation.'},
      {mz:51,i:20,ion:'[C4H3]+',note:''}
    ]
  },
  {
    id: 'methoxyacetophenone', name: "4'-Methoxyacetophenone", formula: 'C9H10O2', mw: 150,
    tag: 'Aryl ketone', blurb: 'A para-disubstituted ring: two "doublets" (AA′BB′).',
    structure: [{t:'CH₃',g:'om'},'O–',{t:'C₆H₄',g:'ar'},'–C(=O)–',{t:'CH₃',g:'a'}],
    h1: [
      {g:'ar', d:7.94, n:2, mult:'d', J:[{J:8.9,k:1}], note:'H ortho to C=O: deshielded by the carbonyl (electron-withdrawing). Para pattern → apparent doublet (really AA′BB′).'},
      {g:'ar', d:6.93, n:2, mult:'d', J:[{J:8.9,k:1}], note:'H ortho to OMe: shielded by electron donation from oxygen.'},
      {g:'om', d:3.87, n:3, mult:'s', J:[], note:'Ar–OCH₃: methoxy singlet, 3.7–3.9 ppm.'},
      {g:'a', d:2.55, n:3, mult:'s', J:[], note:'CH₃–C=O of an aryl ketone (slightly downfield of acetone, 2.17).'}
    ],
    c13: [
      {g:'co', d:196.8, type:'C', note:'Conjugated ketone C=O (< 200 ppm due to conjugation).'},
      {g:'ar', d:163.5, type:'C', note:'C–OMe (ipso to O) — strongly deshielded.'},
      {g:'ar', d:130.6, type:'CH', note:'CH ortho to C=O.'},
      {g:'ar', d:130.3, type:'C', note:'C ipso to C=O.'},
      {g:'ar', d:113.7, type:'CH', note:'CH ortho to OMe — shielded.'},
      {g:'om', d:55.5, type:'CH3', note:'OCH₃.'},
      {g:'a', d:26.3, type:'CH3', note:'C(=O)CH₃.'}
    ],
    ir: [
      {w:3005,i:0.2,width:15,label:'Aromatic C–H stretch'},
      {w:2960,i:0.25,width:20,label:'sp³ C–H stretch'},
      {w:2840,i:0.2,width:15,label:'O–CH₃ C–H stretch'},
      {w:1676,i:0.95,width:20,label:'Conjugated C=O stretch (lowered from 1715 by conjugation)'},
      {w:1600,i:0.7,width:12,label:'Aromatic C=C'},
      {w:1510,i:0.45,width:10,label:'Aromatic C=C'},
      {w:1360,i:0.4,width:12,label:'CH₃ bend'},
      {w:1258,i:0.9,width:20,label:'Aryl–O stretch (aryl alkyl ether)'},
      {w:1170,i:0.55,width:15,label:'C–O / C–C'},
      {w:1030,i:0.5,width:15,label:'O–CH₃ stretch'},
      {w:833,i:0.6,width:12,label:'para-disubstituted C–H oop (800–860)'}
    ],
    ms: [
      {mz:150,i:45,ion:'[C9H10O2]•+',note:'Molecular ion.'},
      {mz:135,i:100,ion:'[CH3OC6H4CO]+',note:'α-cleavage: loss of CH₃• → resonance-stabilised aroyl cation (base peak).'},
      {mz:107,i:10,ion:'[CH3OC6H4]+',note:'135 – CO (28).'},
      {mz:92,i:12,ion:'',note:'107 – CH₃•.'},
      {mz:77,i:15,ion:'[C6H5]+',note:''},
      {mz:43,i:10,ion:'[CH3CO]+',note:'Acylium.'}
    ]
  },
  {
    id: 'acetic-acid', name: 'Acetic acid', formula: 'C2H4O2', mw: 60,
    tag: 'Carboxylic acid', blurb: 'The famous "hairy beard" O–H in the IR, and a proton above 11 ppm.',
    structure: [{t:'CH₃',g:'a'},'–C(=O)–O',{t:'H',g:'b'}],
    h1: [
      {g:'b', d:11.4, n:1, mult:'br s', J:[], broad:true, note:'Carboxylic acid O–H: 10–13 ppm, broad (H-bonded dimers, exchange). Disappears with D₂O.'},
      {g:'a', d:2.10, n:3, mult:'s', J:[], note:'CH₃ α to C=O → singlet.'}
    ],
    c13: [
      {g:'co', d:178.0, type:'C', note:'Acid C=O (170–185 ppm).'},
      {g:'a', d:20.8, type:'CH3', note:'CH₃.'}
    ],
    ir: [
      {w:3000,i:0.75,width:520,label:'Acid O–H stretch: very broad 2500–3300, overlaps C–H'},
      {w:2650,i:0.35,width:80,label:'O–H overtone/combination shoulders'},
      {w:1712,i:0.97,width:30,label:'Acid C=O stretch (H-bonded dimer, ~1710)'},
      {w:1410,i:0.45,width:20,label:'C–O–H in-plane bend'},
      {w:1294,i:0.7,width:24,label:'C–O stretch'},
      {w:940,i:0.45,width:50,label:'O–H out-of-plane bend (broad, dimer)'}
    ],
    ms: [
      {mz:60,i:75,ion:'[C2H4O2]•+',note:'Molecular ion.'},
      {mz:45,i:90,ion:'[COOH]+',note:'Loss of CH₃• — carboxyl cation, typical for acids.'},
      {mz:43,i:100,ion:'[CH3CO]+',note:'Loss of •OH (17) → acylium, base peak.'},
      {mz:42,i:12,ion:'[CH2CO]•+',note:'Ketene radical cation.'},
      {mz:15,i:15,ion:'[CH3]+',note:''}
    ]
  },
  {
    id: 'benzonitrile', name: 'Benzonitrile', formula: 'C7H5N', mw: 103,
    tag: 'Nitrile', blurb: 'A sharp C≡N band in the quiet triple-bond window.',
    structure: [{t:'C₆H₅',g:'ar'},'–C≡N'],
    h1: [
      {g:'ar', d:7.65, n:2, mult:'d', J:[{J:7.7,k:1}], note:'ortho H — nitrile is electron-withdrawing. (Simplified as a doublet; really a multiplet.)'},
      {g:'ar', d:7.60, n:1, mult:'t', J:[{J:7.6,k:2}], note:'para H.'},
      {g:'ar', d:7.47, n:2, mult:'t', J:[{J:7.7,k:2}], note:'meta H.'}
    ],
    c13: [
      {g:'ar', d:132.8, type:'CH', note:'para CH.'},
      {g:'ar', d:132.1, type:'CH', note:'ortho CH.'},
      {g:'ar', d:129.1, type:'CH', note:'meta CH.'},
      {g:'cn', d:118.8, type:'C', note:'C≡N carbon (115–125 ppm) — absent in DEPT.'},
      {g:'ar', d:112.4, type:'C', note:'Ipso C (shielded by the nitrile anisotropy).'}
    ],
    ir: [
      {w:3065,i:0.25,width:15,label:'Aromatic C–H stretch'},
      {w:2229,i:0.75,width:12,label:'C≡N stretch (2210–2260) — sharp, diagnostic'},
      {w:1598,i:0.3,width:10,label:'Aromatic C=C'},
      {w:1491,i:0.45,width:10,label:'Aromatic C=C'},
      {w:1447,i:0.55,width:10,label:'Aromatic C=C'},
      {w:758,i:0.8,width:12,label:'Monosubst. benzene oop'},
      {w:688,i:0.85,width:12,label:'Monosubst. benzene ring bend'}
    ],
    ms: [
      {mz:103,i:100,ion:'[C7H5N]•+',note:'Molecular ion = base peak. Odd mass → odd number of N (nitrogen rule).'},
      {mz:76,i:30,ion:'[C6H4]•+',note:'Loss of HCN (27) — typical of aromatic nitriles.'},
      {mz:77,i:6,ion:'[C6H5]+',note:''},
      {mz:50,i:12,ion:'[C4H2]•+',note:'76 – C₂H₂.'}
    ]
  },
  {
    id: '1-bromopropane', name: '1-Bromopropane', formula: 'C3H7Br', mw: 122,
    tag: 'Alkyl halide', blurb: 'Bromine announces itself: twin M and M+2 peaks of equal height.',
    structure: [{t:'CH₃',g:'a'},'–',{t:'CH₂',g:'b'},'–',{t:'CH₂',g:'c'},'–Br'],
    h1: [
      {g:'c', d:3.40, n:2, mult:'t', J:[{J:6.8,k:2}], note:'CH₂–Br: deshielded by electronegative Br (3.3–3.5 ppm) → triplet.'},
      {g:'b', d:1.89, n:2, mult:'sext', J:[{J:7.0,k:5}], note:'Central CH₂ has 5 neighbours (3 + 2). With similar J values → apparent sextet (n+1 = 6).'},
      {g:'a', d:1.03, n:3, mult:'t', J:[{J:7.4,k:2}], note:'CH₃ → triplet.'}
    ],
    c13: [
      {g:'c', d:35.9, type:'CH2', note:'CH₂Br.'},
      {g:'b', d:26.1, type:'CH2', note:'Central CH₂.'},
      {g:'a', d:13.0, type:'CH3', note:'CH₃.'}
    ],
    ir: [
      {w:2965,i:0.65,width:28,label:'sp³ C–H stretch'},
      {w:2875,i:0.35,width:18,label:'sp³ C–H stretch'},
      {w:1460,i:0.45,width:14,label:'CH₂ / CH₃ bend'},
      {w:1250,i:0.55,width:12,label:'CH₂–X wag (1150–1300)'},
      {w:645,i:0.65,width:16,label:'C–Br stretch (500–690)'}
    ],
    ms: [
      {mz:124,i:25,ion:'[C3H7⁸¹Br]•+',note:'M+2: ⁸¹Br isotopologue.'},
      {mz:122,i:26,ion:'[C3H7⁷⁹Br]•+',note:'M: ⁷⁹Br isotopologue. ⁷⁹Br:⁸¹Br ≈ 1:1 → twin peaks.'},
      {mz:43,i:100,ion:'[C3H7]+',note:'Loss of Br• — weak C–Br bond breaks easily. Base peak.'},
      {mz:41,i:40,ion:'[C3H5]+',note:'Allyl cation (43 – H₂).'},
      {mz:29,i:10,ion:'[C2H5]+',note:''},
      {mz:27,i:35,ion:'[C2H3]+',note:''}
    ]
  }
];

window.GROUP_COLORS = ['#2563eb','#db2777','#059669','#d97706','#7c3aed','#0891b2','#dc2626'];
window.groupColor = function (mol, g) {
  const order = [];
  (mol.structure || []).forEach(tk => { if (typeof tk === 'object' && !order.includes(tk.g)) order.push(tk.g); });
  [...(mol.h1||[]), ...(mol.c13||[])].forEach(s => { if (!order.includes(s.g)) order.push(s.g); });
  const idx = order.indexOf(g);
  return window.GROUP_COLORS[(idx < 0 ? 0 : idx) % window.GROUP_COLORS.length];
};
window.renderStructure = function (mol, activeG) {
  return (mol.structure || []).map(tk => {
    if (typeof tk === 'string') return `<span class="st-plain">${tk}</span>`;
    const c = window.groupColor(mol, tk.g);
    return `<span class="st-grp${activeG === tk.g ? ' on' : ''}" data-g="${tk.g}" style="--gc:${c}">${tk.t}</span>`;
  }).join('');
};
window.fmtFormula = f => f.replace(/(\d+)/g, '<sub>$1</sub>');
window.dbe = function (formula) {
  const m = {}; formula.replace(/([A-Z][a-z]?)(\d*)/g, (_, el, n) => { m[el] = (m[el] || 0) + (n ? +n : 1); });
  const C = m.C||0, H = m.H||0, N = m.N||0, X = (m.Cl||0)+(m.Br||0)+(m.F||0)+(m.I||0);
  return C - (H + X)/2 + N/2 + 1;
};
