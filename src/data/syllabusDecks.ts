import { BoardType, StudyPack, SyllabusSubject } from '../types';

export const SYLLABUS_SUBJECTS: SyllabusSubject[] = [
  'Physics',
  'Chemistry',
  'Mathematics',
  'Biology',
  'Computer Science',
];

export const BOARD_LABELS: Record<BoardType, string> = {
  cbse: 'CBSE Class 12 (NCERT)',
  stateboard: 'State Board 12th (SCERT)',
};

export const CHAPTERS_BY_BOARD_SUBJECT: Record<
  BoardType,
  Record<SyllabusSubject, string[]>
> = {
  cbse: {
    Physics: [
      'Electrostatic Potential & Capacitance',
      'Current Electricity & Kirchhoff’s Rules',
      'Moving Charges & Magnetism',
      'Ray & Wave Optics',
      'Semiconductor Electronics',
    ],
    Chemistry: [
      'Solutions & Colligative Properties',
      'Electrochemistry & Nernst Equation',
      'Chemical Kinetics',
      'Coordination Compounds',
      'Aldehydes, Ketones & Carboxylic Acids',
    ],
    Mathematics: [
      'Matrices & Determinants',
      'Continuity & Differentiability',
      'Integrals & Definite Properties',
      'Differential Equations',
      'Vectors & 3D Geometry',
    ],
    Biology: [
      'Sexual Reproduction in Flowering Plants',
      'Molecular Basis of Inheritance',
      'Human Health & Disease',
      'Biotechnology: Principles & Processes',
      'Organisms, Populations & Ecosystems',
    ],
    'Computer Science': [
      'Exception & File Handling in Python',
      'Stack Data Structure & Algorithms',
      'Computer Networks & Protocols',
      'Relational Databases & SQL Queries',
      'Python-SQL Connectivity',
    ],
  },
  stateboard: {
    Physics: [
      'Electrostatics & Gauss’s Law',
      'Current Electricity & Wheatstone Bridge',
      'Electromagnetic Induction & AC',
      'Dual Nature of Radiation & Matter',
      'Atomic, Nuclear & Semiconductor Physics',
    ],
    Chemistry: [
      'Metallurgy & p-Block Elements',
      'Solid State & Crystal Lattices',
      'Chemical Kinetics & Ionic Equilibrium',
      'Electrochemistry & Kohlrausch’s Law',
      'Carbonyl Compounds & Biomolecules',
    ],
    Mathematics: [
      'Applications of Matrices & Determinants',
      'Complex Numbers & Theory of Equations',
      'Applications of Differential Calculus',
      'Applications of Integration',
      'Ordinary Differential Equations & Probability',
    ],
    Biology: [
      'Asexual & Sexual Reproduction in Plants',
      'Classical & Molecular Genetics',
      'Microbes in Human Welfare & Immunology',
      'Applications of Biotechnology',
      'Biodiversity & Environmental Issues',
    ],
    'Computer Science': [
      'Functions, Scope & Algorithmic Strategies',
      'Python Control Structures & Strings',
      'Lists, Tuples, Sets & Dictionaries',
      'Database Concepts & SQL Commands',
      'Python-MySQL & Data Visualization',
    ],
  },
};

export const CORE_STUDY_PACKS: Record<SyllabusSubject, Omit<StudyPack, 'board'>> = {
  Physics: {
    subject: 'Physics',
    chapter: 'Electrostatics, Current & Optics Core',
    source: 'core',
    flashcards: [
      {
        id: 'phy-fc-1',
        front: 'Gauss’s Law in Electrostatics',
        back: 'Total electric flux through a closed surface equals q_enclosed / ε₀, independent of the surface shape.',
        hint: 'Φ = ∮ E · dA = q / ε₀',
      },
      {
        id: 'phy-fc-2',
        front: 'Kirchhoff’s Junction & Loop Rules',
        back: 'Junction rule conserves electric charge (ΣI = 0); Loop rule conserves energy (ΣΔV = 0).',
        hint: 'Charge in = Charge out',
      },
      {
        id: 'phy-fc-3',
        front: 'Balanced Wheatstone Bridge Condition',
        back: 'No current flows through the galvanometer when the ratio of adjacent resistances matches: P / Q = R / S.',
        hint: 'Zero deflection when P·S = Q·R',
      },
      {
        id: 'phy-fc-4',
        front: 'Einstein’s Photoelectric Equation',
        back: 'Maximum kinetic energy of emitted photoelectrons is K_max = hν − Φ₀, where Φ₀ is the metal work function.',
        hint: 'Threshold frequency ν₀ = Φ₀ / h',
      },
    ],
    matches: [
      { id: 'phy-m-1', left: 'Electric Capacitance (C)', right: 'Farad (C / V)' },
      { id: 'phy-m-2', left: 'Magnetic Flux (Φ_B)', right: 'Weber (T · m²)' },
      { id: 'phy-m-3', left: 'Lens Maker’s Power (P)', right: 'Dioptre (1 / f in m)' },
      { id: 'phy-m-4', left: 'p-n Junction Forward Bias', right: 'Depletion width decreases' },
    ],
    quiz: [
      {
        id: 'phy-q-1',
        subject: 'Physics',
        question:
          'When a dielectric slab (K > 1) is inserted between the plates of an isolated charged capacitor, what happens to its potential difference?',
        options: [
          'Increases by a factor of K',
          'Decreases by a factor of K',
          'Remains unchanged',
          'Becomes zero',
        ],
        correctIndex: 1,
        explanation:
          'For an isolated capacitor, charge Q stays constant while capacitance becomes K·C, so V = Q / (K·C) decreases by factor K.',
      },
      {
        id: 'phy-q-2',
        subject: 'Physics',
        question:
          'In Young’s double-slit experiment, if the screen distance D is doubled and slit separation d is halved, the fringe width β:',
        options: [
          'Remains the same',
          'Doubles',
          'Becomes four times',
          'Becomes one-fourth',
        ],
        correctIndex: 2,
        explanation:
          'Fringe width β = λD / d. Doubling D and halving d multiplies β by 2 / (1/2) = 4.',
      },
      {
        id: 'phy-q-3',
        subject: 'Physics',
        question:
          'Which conservation principle directly underlies Lenz’s law in electromagnetic induction?',
        options: [
          'Conservation of linear momentum',
          'Conservation of energy',
          'Conservation of angular momentum',
          'Conservation of mass',
        ],
        correctIndex: 1,
        explanation:
          'Induced EMF opposes the change in magnetic flux so mechanical work must be done against it, conserving energy.',
      },
      {
        id: 'phy-q-4',
        subject: 'Physics',
        question:
          'At room temperature, an intrinsic silicon crystal is doped with pentavalent phosphorus. The majority carriers are:',
        options: ['Holes', 'Positrons', 'Electrons', 'Alpha ions'],
        correctIndex: 2,
        explanation:
          'Pentavalent donor impurities donate extra conduction electrons, forming an n-type semiconductor.',
      },
    ],
  },
  Chemistry: {
    subject: 'Chemistry',
    chapter: 'Electrochemistry, Kinetics & Coordination Core',
    source: 'core',
    flashcards: [
      {
        id: 'chem-fc-1',
        front: 'Nernst Equation at 298 K',
        back: 'E_cell = E°_cell − (0.0591 / n) log₁₀([Products] / [Reactants]), linking electrode potential to ion concentration.',
        hint: 'n = moles of electrons transferred',
      },
      {
        id: 'chem-fc-2',
        front: 'First-Order Half-Life Formula',
        back: 't₁/₂ = 0.693 / k. Crucially, the half-life of a first-order reaction is independent of initial reactant concentration.',
        hint: 'Same time for 100→50 and 50→25',
      },
      {
        id: 'chem-fc-3',
        front: 'Kohlrausch’s Law of Independent Migration',
        back: 'Limiting molar conductivity of an electrolyte equals the sum of limiting ionic conductivities of its cation and anion.',
        hint: 'Λ°m = ν₊λ°₊ + ν₋λ°₋',
      },
      {
        id: 'chem-fc-4',
        front: 'Tollens’ Reagent vs Fehling’s Test',
        back: 'Aldehydes reduce Tollens’ reagent to a silver mirror; ketones generally do not react with Tollens’ or Fehling’s solution.',
        hint: 'Distinguishes aldehydes from ketones',
      },
    ],
    matches: [
      { id: 'chem-m-1', left: 'Zero-order rate constant unit', right: 'mol L⁻¹ s⁻¹' },
      { id: 'chem-m-2', left: 'First-order rate constant unit', right: 's⁻¹' },
      { id: 'chem-m-3', left: 'EDTA⁴⁻ ligand denticity', right: 'Hexadentate (6 donor sites)' },
      { id: 'chem-m-4', left: 'Cannizzaro reaction substrate', right: 'Aldehyde without α-hydrogen' },
    ],
    quiz: [
      {
        id: 'chem-q-1',
        subject: 'Chemistry',
        question:
          'If a first-order reaction is 75% complete in 60 minutes, what is its half-life (t₁/₂)?',
        options: ['15 minutes', '20 minutes', '30 minutes', '45 minutes'],
        correctIndex: 2,
        explanation:
          '75% completion corresponds to two half-lives (100% → 50% → 25% left), so t₁/₂ = 60 / 2 = 30 minutes.',
      },
      {
        id: 'chem-q-2',
        subject: 'Chemistry',
        question:
          'Which colligative property is most preferred for determining the molar mass of proteins and polymers?',
        options: [
          'Elevation in boiling point',
          'Osmotic pressure',
          'Depression in freezing point',
          'Relative lowering of vapour pressure',
        ],
        correctIndex: 1,
        explanation:
          'Osmotic pressure gives measurable values at room temperature even for very dilute macromolecular solutions.',
      },
      {
        id: 'chem-q-3',
        subject: 'Chemistry',
        question:
          'In the coordination complex [Fe(CN)₆]⁴⁻, what is the oxidation state of iron?',
        options: ['+2', '+3', '+4', '0'],
        correctIndex: 0,
        explanation: 'Each CN⁻ carries −1 charge: x + 6(−1) = −4, giving x = +2.',
      },
      {
        id: 'chem-q-4',
        subject: 'Chemistry',
        question:
          'Which reagent converts a primary alcohol directly into a carboxylic acid without stopping at the aldehyde?',
        options: [
          'PCC in CH₂Cl₂',
          'Heated Cu at 573 K',
          'Acidified KMnO₄',
          'Dry HCl / ZnCl₂',
        ],
        correctIndex: 2,
        explanation:
          'Acidified KMnO₄ is a strong oxidizing agent that oxidizes primary alcohols completely to carboxylic acids.',
      },
    ],
  },
  Mathematics: {
    subject: 'Mathematics',
    chapter: 'Matrices, Calculus & Differential Equations Core',
    source: 'core',
    flashcards: [
      {
        id: 'math-fc-1',
        front: 'Adjoint & Inverse Matrix Identity',
        back: 'For any square matrix A of order n, A · adj(A) = |A| Iₙ, and |adj(A)| = |A|^(n−1) when |A| ≠ 0.',
        hint: 'A⁻¹ = adj(A) / |A|',
      },
      {
        id: 'math-fc-2',
        front: 'King’s Property of Definite Integrals',
        back: '∫ₐᵇ f(x) dx = ∫ₐᵇ f(a + b − x) dx. Adding the original and transformed integrals often cancels the integrand to 1.',
        hint: 'For 0 to π/2, sin x ↔ cos x',
      },
      {
        id: 'math-fc-3',
        front: 'Linear Differential Equation Integrating Factor',
        back: 'For dy/dx + P(x)y = Q(x), the integrating factor is IF = e^(∫ P(x) dx), and solution is y·IF = ∫ Q·IF dx + C.',
        hint: 'Multiply every term by IF',
      },
      {
        id: 'math-fc-4',
        front: 'Condition for Perpendicular Vectors',
        back: 'Two non-zero vectors a and b are perpendicular if and only if their dot product a · b = 0.',
        hint: 'cos 90° = 0',
      },
    ],
    matches: [
      { id: 'math-m-1', left: 'd/dx [tan⁻¹(x)]', right: '1 / (1 + x²)' },
      { id: 'math-m-2', left: '∫ eˣ [f(x) + f′(x)] dx', right: 'eˣ · f(x) + C' },
      { id: 'math-m-3', left: '|k · A| for n×n matrix A', right: 'kⁿ |A|' },
      { id: 'math-m-4', left: 'Area of triangle with sides a, b', right: '½ |a × b|' },
    ],
    quiz: [
      {
        id: 'math-q-1',
        subject: 'Mathematics',
        question:
          'If A is a 3 × 3 invertible matrix with |A| = 4, what is the value of |adj(A)|?',
        options: ['4', '12', '16', '64'],
        correctIndex: 2,
        explanation: 'Using |adj(A)| = |A|^(n−1) with n = 3, we get 4^(3−1) = 4² = 16.',
      },
      {
        id: 'math-q-2',
        subject: 'Mathematics',
        question:
          'What is the value of the definite integral ∫₀^(π/2) [sin x / (sin x + cos x)] dx?',
        options: ['0', 'π / 4', 'π / 2', '1'],
        correctIndex: 1,
        explanation:
          'Applying ∫₀ᵃ f(x)dx = ∫₀ᵃ f(a−x)dx and adding gives 2I = ∫₀^(π/2) 1 dx = π/2, so I = π/4.',
      },
      {
        id: 'math-q-3',
        subject: 'Mathematics',
        question:
          'Find the order and degree of the differential equation (d²y/dx²)³ + (dy/dx)² + sin(dy/dx) = 0.',
        options: [
          'Order 2, Degree 3',
          'Order 2, Degree not defined',
          'Order 3, Degree 2',
          'Order 1, Degree 3',
        ],
        correctIndex: 1,
        explanation:
          'Highest derivative is d²y/dx² (order 2), but sin(dy/dx) makes it non-polynomial in derivatives, so degree is not defined.',
      },
      {
        id: 'math-q-4',
        subject: 'Mathematics',
        question:
          'If P(A) = 0.6, P(B) = 0.5, and P(A ∩ B) = 0.3, what is P(A | B)?',
        options: ['0.5', '0.6', '0.3', '0.8'],
        correctIndex: 1,
        explanation: 'Conditional probability P(A | B) = P(A ∩ B) / P(B) = 0.3 / 0.5 = 0.6.',
      },
    ],
  },
  Biology: {
    subject: 'Biology',
    chapter: 'Genetics, Biotechnology & Immunology Core',
    source: 'core',
    flashcards: [
      {
        id: 'bio-fc-1',
        front: 'Central Dogma of Molecular Biology',
        back: 'Genetic information flows from DNA → (Transcription) → mRNA → (Translation) → Polypeptide/Protein.',
        hint: 'Proposed by Francis Crick',
      },
      {
        id: 'bio-fc-2',
        front: 'Lac Operon Inducer Mechanism',
        back: 'Lactose (allolactose) acts as the inducer, binding the repressor protein and freeing the operator for RNA polymerase.',
        hint: 'Negative inducible operon',
      },
      {
        id: 'bio-fc-3',
        front: 'Three Steps of PCR Amplification',
        back: '1) Denaturation (94°C), 2) Primer Annealing (~55°C), 3) Extension (72°C) using thermostable Taq polymerase.',
        hint: 'Doubles DNA copies each cycle',
      },
      {
        id: 'bio-fc-4',
        front: 'Active vs Passive Immunity',
        back: 'Active immunity develops memory cells after antigen exposure or vaccination; passive immunity transfers ready-made antibodies (e.g., IgA in colostrum).',
        hint: 'Memory vs Immediate protection',
      },
    ],
    matches: [
      { id: 'bio-m-1', left: 'Restriction Endonuclease (EcoRI)', right: 'Cuts DNA at palindromic 5′-GAATTC-3′' },
      { id: 'bio-m-2', left: 'AUG Start Codon', right: 'Codes for Methionine' },
      { id: 'bio-m-3', left: 'Taq Polymerase source', right: 'Thermus aquaticus' },
      { id: 'bio-m-4', left: 'IgE Antibody role', right: 'Mediates allergic response' },
    ],
    quiz: [
      {
        id: 'bio-q-1',
        subject: 'Biology',
        question:
          'During DNA replication, Okazaki fragments on the lagging strand are joined together by which enzyme?',
        options: ['DNA helicase', 'DNA ligase', 'Primase', 'Topoisomerase'],
        correctIndex: 1,
        explanation:
          'DNA ligase seals the phosphodiester nicks between Okazaki fragments to form a continuous strand.',
      },
      {
        id: 'bio-q-2',
        subject: 'Biology',
        question:
          'In gel electrophoresis, separated DNA fragments move toward the anode because DNA is:',
        options: [
          'Positively charged due to nitrogen bases',
          'Negatively charged due to phosphate groups',
          'Neutral and carried by buffer salts',
          'Hydrophobic inside agarose pores',
        ],
        correctIndex: 1,
        explanation:
          'The sugar-phosphate backbone carries negative charges, so DNA migrates toward the positive anode.',
      },
      {
        id: 'bio-q-3',
        subject: 'Biology',
        question:
          'Which flower structure develops into the seed coat after double fertilization?',
        options: ['Ovary wall', 'Integuments of ovule', 'Nucellus', 'Synergids'],
        correctIndex: 1,
        explanation:
          'The outer and inner integuments harden into the protective testa and tegmen of the seed coat.',
      },
      {
        id: 'bio-q-4',
        subject: 'Biology',
        question:
          'Bt toxin crystals produced by Bacillus thuringiensis become active inside the insect gut because of:',
        options: [
          'Acidic pH in insect stomach',
          'Alkaline pH in insect midgut',
          'High body temperature',
          'Presence of cellulose',
        ],
        correctIndex: 1,
        explanation:
          'The alkaline gut pH solubilizes the protoxin crystal and converts it into active pore-forming toxin.',
      },
    ],
  },
  'Computer Science': {
    subject: 'Computer Science',
    chapter: 'Python Data Structures, SQL & Networks Core',
    source: 'core',
    flashcards: [
      {
        id: 'cs-fc-1',
        front: 'Stack Operations (LIFO)',
        back: 'Push adds to top and Pop removes from top in O(1) time. Used in function call frames, expression evaluation, and undo stacks.',
        hint: 'Last In, First Out',
      },
      {
        id: 'cs-fc-2',
        front: 'SQL WHERE vs HAVING Clause',
        back: 'WHERE filters individual rows before grouping; HAVING filters aggregated groups formed by GROUP BY.',
        hint: 'HAVING works with COUNT/SUM/AVG',
      },
      {
        id: 'cs-fc-3',
        front: 'Python File Modes: w vs a vs r+',
        back: 'Mode "w" overwrites or creates a file; "a" appends at end; "r+" opens an existing file for both reading and writing.',
        hint: 'Use "with open(...) as f:" to auto-close',
      },
      {
        id: 'cs-fc-4',
        front: 'TCP vs UDP Transport Protocols',
        back: 'TCP is connection-oriented with guaranteed ordered delivery; UDP is connectionless and low-latency for live streaming or DNS.',
        hint: 'Reliability vs Speed',
      },
    ],
    matches: [
      { id: 'cs-m-1', left: 'PRIMARY KEY constraint', right: 'Unique + NOT NULL column' },
      { id: 'cs-m-2', left: 'pickle.dump(obj, f)', right: 'Serializes Python object to binary file' },
      { id: 'cs-m-3', left: 'HTTPS default port', right: 'Port 443' },
      { id: 'cs-m-4', left: 'Binary Search requirement', right: 'Sorted array/list' },
    ],
    quiz: [
      {
        id: 'cs-q-1',
        subject: 'Computer Science',
        question:
          'What will be the output of the Python expression: ("Vetri26"[::-2])?',
        options: ['6itV', '6rV', '6teV', 'Vti6'],
        correctIndex: 0,
        explanation:
          'Slicing with step -2 starts at index 6 ("6"), then index 4 ("i"), index 2 ("t"), and index 0 ("V") → "6itV".',
      },
      {
        id: 'cs-q-2',
        subject: 'Computer Science',
        question:
          'Which SQL aggregate function counts all rows in a table including rows with NULL values?',
        options: ['COUNT(column)', 'COUNT(*)', 'SUM(*)', 'TOTAL(column)'],
        correctIndex: 1,
        explanation:
          'COUNT(*) counts every row regardless of NULLs, whereas COUNT(column) ignores NULL values in that column.',
      },
      {
        id: 'cs-q-3',
        subject: 'Computer Science',
        question:
          'Which networking device operates at the Network Layer (Layer 3) to forward packets between different IP subnets?',
        options: ['Repeater', 'Hub', 'Router', 'Modem'],
        correctIndex: 2,
        explanation:
          'A router inspects IP addresses to determine the optimal path across different networks.',
      },
      {
        id: 'cs-q-4',
        subject: 'Computer Science',
        question:
          'In Python, which block inside a try...except structure always executes whether an exception occurred or not?',
        options: ['else', 'finally', 'catch', 'ensure'],
        correctIndex: 1,
        explanation:
          'The finally block always runs after try/except, ideal for closing files or database connections.',
      },
    ],
  },
};
