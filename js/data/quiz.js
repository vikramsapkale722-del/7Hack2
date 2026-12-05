/**
 * Sample MCQ Quizzes (Replaceable Data Module)
 * Backend integration point: Replace with Gemini-generated quiz items stored in Supabase.
 */

export const SAMPLE_QUIZZES = {
  'mat-neural-nets': [
    {
      id: 'q-nn-1',
      difficulty: 'Easy',
      question: 'What is the primary purpose of an activation function like ReLU in hidden layers?',
      options: [
        'To reduce dataset file size before training',
        'To introduce non-linearity so the network can learn complex patterns',
        'To automatically normalize all input images to grayscale',
        'To replace the need for a loss function'
      ],
      correctIndex: 1,
      explanation:
        'Without non-linear activation functions, stacked linear layers collapse into a single linear mapping. ReLU introduces non-linearity while keeping gradients strong for positive activations.'
    },
    {
      id: 'q-nn-2',
      difficulty: 'Medium',
      question: 'Which mathematical rule enables backpropagation to compute gradients across stacked layers efficiently?',
      options: [
        'Bayes’ Theorem',
        'The Chain Rule of Calculus',
        'L’Hôpital’s Rule',
        'The Pythagorean Identity'
      ],
      correctIndex: 1,
      explanation:
        'Backpropagation repeatedly applies the calculus chain rule in reverse order from the loss function back to earlier weights, reusing intermediate derivatives.'
    },
    {
      id: 'q-nn-3',
      difficulty: 'Easy',
      question: 'Which output activation function is best suited for mutually exclusive 10-class image classification?',
      options: ['ReLU', 'Linear', 'Softmax', 'Tanh'],
      correctIndex: 2,
      explanation:
        'Softmax exponentiates and normalizes raw logits so they represent valid probabilities across the 10 classes that sum to 1.'
    },
    {
      id: 'q-nn-4',
      difficulty: 'Medium',
      question: 'If all weights in a multi-layer neural network are initialized to 0, what happens during training?',
      options: [
        'Training converges twice as fast',
        'Neurons in the same layer remain symmetric and learn identical features',
        'Cross-entropy loss drops to zero immediately',
        'ReLU converts every input into a negative number'
      ],
      correctIndex: 1,
      explanation:
        'Zero initialization fails to break symmetry, causing every neuron in a hidden layer to receive identical gradients and updates.'
    },
    {
      id: 'q-nn-5',
      difficulty: 'Hard',
      question: 'During gradient descent, if the loss oscillates wildly or becomes NaN, what is the most likely cause?',
      options: [
        'The learning rate (η) is too large',
        'The training set has too many labels',
        'The batch size is divisible by 2',
        'The bias terms are non-zero'
      ],
      correctIndex: 0,
      explanation:
        'An excessively large learning rate causes weight updates to overshoot the minimum of the loss surface, leading to divergence or numerical overflow (NaN).'
    },
    {
      id: 'q-nn-6',
      difficulty: 'Medium',
      question: 'Which statement accurately distinguishes Backpropagation from Adam?',
      options: [
        'Adam computes gradients, while Backpropagation chooses the batch size',
        'Backpropagation computes gradients; Adam uses those gradients to update parameters',
        'They are identical names for the same activation function',
        'Backpropagation is only used during inference'
      ],
      correctIndex: 1,
      explanation:
        'Backpropagation calculates ∂L/∂w for each parameter, whereas optimizers such as SGD or Adam decide how those gradients adjust the weights.'
    }
  ],

  'mat-cellular-resp': [
    {
      id: 'q-bio-1',
      difficulty: 'Easy',
      question: 'In which part of a eukaryotic cell does glycolysis take place?',
      options: ['Mitochondrial matrix', 'Cytosol (cytoplasm)', 'Inner mitochondrial membrane', 'Nucleolus'],
      correctIndex: 1,
      explanation:
        'Glycolysis occurs in the cytosol and does not require mitochondria or molecular oxygen.'
    },
    {
      id: 'q-bio-2',
      difficulty: 'Easy',
      question: 'What acts as the final electron acceptor at the end of the mitochondrial Electron Transport Chain?',
      options: ['Carbon dioxide (CO₂)', 'NAD⁺', 'Molecular oxygen (O₂)', 'Pyruvate'],
      correctIndex: 2,
      explanation:
        'Oxygen (O₂) accepts electrons at Complex IV and combines with H⁺ protons to form water (H₂O).'
    },
    {
      id: 'q-bio-3',
      difficulty: 'Medium',
      question: 'What is the primary purpose of anaerobic fermentation in muscle cells or yeast?',
      options: [
        'To directly generate 28 ATP per pyruvate',
        'To regenerate NAD⁺ so glycolysis can keep running',
        'To convert H₂O back into O₂',
        'To speed up the Krebs cycle without Acetyl-CoA'
      ],
      correctIndex: 1,
      explanation:
        'Fermentation oxidizes NADH back into NAD⁺, ensuring glycolysis has the electron acceptor it needs to continue making 2 net ATP.'
    },
    {
      id: 'q-bio-4',
      difficulty: 'Medium',
      question: 'Approximately how many total ATP molecules are produced per glucose during full aerobic respiration?',
      options: ['2 ATP', '4 ATP', '30–32 ATP', '120 ATP'],
      correctIndex: 2,
      explanation:
        'Glycolysis (2 net) + Krebs cycle (2) + Oxidative phosphorylation (~26–28) combine for roughly 30–32 ATP per glucose molecule.'
    },
    {
      id: 'q-bio-5',
      difficulty: 'Hard',
      question: 'Why does each NADH molecule yield more ATP than each FADH₂ molecule in oxidative phosphorylation?',
      options: [
        'NADH enters at Complex I, pumping more protons across the inner membrane than FADH₂ at Complex II',
        'FADH₂ stays in the cytosol and never enters mitochondria',
        'NADH directly binds to glucose',
        'FADH₂ inhibits ATP synthase'
      ],
      correctIndex: 0,
      explanation:
        'Complex I pumps H⁺ ions, whereas Complex II does not. Entering at Complex I therefore builds a larger proton-motive force.'
    },
    {
      id: 'q-bio-6',
      difficulty: 'Medium',
      question: 'During chemiosmosis, H⁺ ions flow through which enzyme complex to synthesize ATP?',
      options: ['Hexokinase', 'RuBisCO', 'ATP synthase', 'Pyruvate dehydrogenase'],
      correctIndex: 2,
      explanation:
        'ATP synthase acts as a molecular turbine powered by protons flowing down their gradient back into the mitochondrial matrix.'
    }
  ],

  'mat-macroeconomics': [
    {
      id: 'q-eco-1',
      difficulty: 'Easy',
      question: 'If a central bank buys government bonds in Open Market Operations, what is the immediate goal?',
      options: [
        'Reduce bank reserves and raise interest rates',
        'Increase bank reserves and lower interest rates (expansionary)',
        'Increase corporate income tax rates',
        'Fix the exchange rate to gold'
      ],
      correctIndex: 1,
      explanation:
        'Buying bonds injects reserves into the banking system, expanding money supply and putting downward pressure on short-term interest rates.'
    },
    {
      id: 'q-eco-2',
      difficulty: 'Medium',
      question: 'If the Marginal Propensity to Consume (MPC) is 0.75, what is the government spending multiplier?',
      options: ['1.33', '3', '4', '0.25'],
      correctIndex: 2,
      explanation:
        'Spending multiplier = 1 / (1 − MPC) = 1 / (1 − 0.75) = 1 / 0.25 = 4.'
    },
    {
      id: 'q-eco-3',
      difficulty: 'Easy',
      question: 'Which term describes rising inflation accompanied by stagnant GDP growth and high unemployment?',
      options: ['Deflation', 'Hypergrowth', 'Stagflation', 'Crowding out'],
      correctIndex: 2,
      explanation:
        'Stagflation combines economic stagnation with rising price levels, classically caused by adverse supply shocks.'
    },
    {
      id: 'q-eco-4',
      difficulty: 'Medium',
      question: 'What is the shape of the Long-Run Phillips Curve?',
      options: [
        'Downward-sloping',
        'Upward-sloping at 45 degrees',
        'Vertical at the natural rate of unemployment (NAIRU)',
        'Horizontal at zero inflation'
      ],
      correctIndex: 2,
      explanation:
        'In the long run, inflation expectations adjust fully, so monetary stimulus cannot permanently hold unemployment below its natural rate.'
    },
    {
      id: 'q-eco-5',
      difficulty: 'Hard',
      question: 'Why might large deficit-financed fiscal stimulus cause "crowding out"?',
      options: [
        'Government borrowing increases demand for loanable funds, raising real interest rates and curbing private investment',
        'It forces central banks to print zero-interest currency',
        'It immediately eliminates all structural unemployment',
        'It lowers the Marginal Propensity to Save to zero'
      ],
      correctIndex: 0,
      explanation:
        'Higher government borrowing pushes up real interest rates in the loanable funds market, making private capital borrowing costlier.'
    },
    {
      id: 'q-eco-6',
      difficulty: 'Medium',
      question: 'A sudden spike in global crude oil prices primarily causes which type of inflation?',
      options: ['Demand-pull inflation', 'Cost-push inflation', 'Asset deflation', 'Monetary contraction'],
      correctIndex: 1,
      explanation:
        'Higher energy input costs raise production expenses across industries, shifting Short-Run Aggregate Supply (SRAS) left and causing cost-push inflation.'
    }
  ],

  'mat-indian-const': [
    {
      id: 'q-law-1',
      difficulty: 'Easy',
      question: 'Which Article empowers citizens to approach the Supreme Court directly for enforcement of Fundamental Rights?',
      options: ['Article 14', 'Article 19', 'Article 32', 'Article 368'],
      correctIndex: 2,
      explanation:
        'Article 32 guarantees the Right to Constitutional Remedies and grants the Supreme Court writ jurisdiction to enforce Fundamental Rights.'
    },
    {
      id: 'q-law-2',
      difficulty: 'Easy',
      question: 'Which writ is issued to examine the legality of a person’s detention and order release if unlawful?',
      options: ['Mandamus', 'Habeas Corpus', 'Quo Warranto', 'Prohibition'],
      correctIndex: 1,
      explanation:
        'Habeas Corpus ("to have the body of") protects personal liberty against arbitrary or illegal detention.'
    },
    {
      id: 'q-law-3',
      difficulty: 'Medium',
      question: 'Which three Articles are collectively referred to as the "Golden Triangle" of the Constitution?',
      options: ['Articles 12, 13, and 14', 'Articles 14, 19, and 21', 'Articles 25, 29, and 30', 'Articles 32, 226, and 356'],
      correctIndex: 1,
      explanation:
        'In Maneka Gandhi (1978), the Supreme Court held that Articles 14 (Equality), 19 (Freedoms), and 21 (Life & Liberty) must be read together.'
    },
    {
      id: 'q-law-4',
      difficulty: 'Medium',
      question: 'Which landmark judgment established the Basic Structure Doctrine?',
      options: [
        'Kesavananda Bharati v. State of Kerala (1973)',
        'A.K. Gopalan v. State of Madras (1950)',
        'Shankari Prasad v. Union of India (1951)',
        'Indra Sawhney v. Union of India (1992)'
      ],
      correctIndex: 0,
      explanation:
        'A 13-judge bench in Kesavananda Bharati (1973) ruled that Parliament cannot amend the Constitution in a way that destroys its basic structure.'
    },
    {
      id: 'q-law-5',
      difficulty: 'Hard',
      question: 'How does High Court writ jurisdiction under Article 226 compare to Supreme Court jurisdiction under Article 32?',
      options: [
        'Article 226 covers both Fundamental Rights and other legal rights, making it wider in subject scope',
        'Article 226 is narrower and applies only to criminal appeals',
        'Article 32 can be invoked for ordinary contractual disputes',
        'High Courts cannot issue Habeas Corpus'
      ],
      correctIndex: 0,
      explanation:
        'Article 32 is strictly for Fundamental Rights (and is itself a Fundamental Right), whereas Article 226 extends to "any other purpose" (legal rights).'
    },
    {
      id: 'q-law-6',
      difficulty: 'Medium',
      question: 'Which writ is issued by a higher court to a lower court or tribunal to prevent it from exceeding its jurisdiction?',
      options: ['Quo Warranto', 'Prohibition', 'Habeas Corpus', 'Mandamus'],
      correctIndex: 1,
      explanation:
        'Prohibition is a preventive writ issued to stop an inferior court or tribunal from acting without or in excess of jurisdiction.'
    }
  ]
};

