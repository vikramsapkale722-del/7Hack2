/**
 * Sample AI Study Chat Context & Demo Replies (Replaceable Data Module)
 * Backend integration point: Replace with Gemini API RAG / grounded chat over material chunks.
 */

export const SAMPLE_CHAT_DATA = {
  'mat-neural-nets': {
    excerpts: [
      'Section 1.2: Each perceptron computes z = w·x + b before applying ReLU(z) = max(0, z).',
      'Section 2.4: Backpropagation uses the chain rule ∂L/∂w = (∂L/∂a)(∂a/∂z)(∂z/∂w).',
      'Section 3.1: Adam combines momentum with adaptive per-parameter learning rates.'
    ],
    suggestedQuestions: [
      'Explain backpropagation in simple terms',
      'Why do we need ReLU instead of linear layers?',
      'What happens if the learning rate is too high?'
    ],
    qaPairs: [
      {
        keywords: ['backprop', 'chain rule', 'gradient', 'simple'],
        answer:
          'Think of backpropagation as assigning credit (or blame) for an error backward through the network. After computing the loss at the output, we use the calculus chain rule to measure how nudging each weight affects that loss, then step in the opposite direction to reduce error.'
      },
      {
        keywords: ['relu', 'activation', 'linear', 'sigmoid'],
        answer:
          'Without non-linear activations like ReLU(x) = max(0, x), stacking 10 layers is mathematically equivalent to a single matrix multiplication. ReLU also keeps gradients healthy for positive values, reducing the vanishing gradient problem compared to Sigmoid.'
      },
      {
        keywords: ['learning rate', 'eta', 'high', 'oscillate', 'slow'],
        answer:
          'The learning rate (η) sets your step size during gradient descent. If η is too high, weights overshoot the valley and loss can diverge or become NaN. If η is too low, training crawls and can stall in flat regions.'
      }
    ]
  },

  'mat-cellular-resp': {
    excerpts: [
      'Page 3: Glycolysis splits 6-carbon glucose into two 3-carbon pyruvates in the cytosol (net 2 ATP, 2 NADH).',
      'Page 11: The Krebs cycle runs twice per glucose inside the mitochondrial matrix.',
      'Page 18: Oxygen serves as the final electron acceptor at Complex IV, forming H₂O.'
    ],
    suggestedQuestions: [
      'Summarize the 3 stages and ATP yield',
      'Why does the body need oxygen at Complex IV?',
      'How is NADH different from FADH₂?'
    ],
    qaPairs: [
      {
        keywords: ['stage', 'atp', 'yield', 'summary', 'total'],
        answer:
          'Aerobic respiration happens in three stages: (1) Glycolysis in the cytosol yields 2 net ATP + 2 NADH; (2) Pyruvate oxidation & Krebs cycle in the matrix yield 2 ATP + NADH/FADH₂; (3) Oxidative phosphorylation on the inner membrane produces ~26–28 ATP, totaling ~30–32 ATP per glucose.'
      },
      {
        keywords: ['oxygen', 'acceptor', 'complex iv', 'fermentation'],
        answer:
          'Oxygen acts as the final electron acceptor at Complex IV, combining with electrons and H⁺ to form water. Without O₂, electrons back up along the chain, halting NADH oxidation and forcing cells into fermentation to regenerate NAD⁺.'
      },
      {
        keywords: ['nadh', 'fadh', 'complex'],
        answer:
          'NADH donates electrons to Complex I, pumping more protons across the inner mitochondrial membrane than FADH₂, which enters later at Complex II. That larger proton gradient lets NADH drive more ATP synthesis.'
      }
    ]
  },

  'mat-macroeconomics': {
    excerpts: [
      'Slide 9: Open Market Operations adjust commercial bank reserves via bond purchases/sales.',
      'Slide 17: Spending Multiplier = 1 / (1 − MPC).',
      'Slide 28: Adverse supply shocks shift SRAS left, triggering stagflation.'
    ],
    suggestedQuestions: [
      'How do Open Market Operations fight inflation?',
      'What causes stagflation?',
      'Calculate an example spending multiplier'
    ],
    qaPairs: [
      {
        keywords: ['omo', 'open market', 'inflation', 'bond', 'rate'],
        answer:
          'To fight inflation, the central bank sells government bonds in Open Market Operations. Banks pay for these bonds using reserves, shrinking liquidity and raising short-term interest rates, which cools borrowing and aggregate demand.'
      },
      {
        keywords: ['stagflation', 'supply', 'sras', 'oil'],
        answer:
          'Stagflation happens when an adverse supply shock (like a sharp jump in energy prices) shifts Short-Run Aggregate Supply (SRAS) leftward. Output falls and unemployment rises at the exact same time prices climb.'
      },
      {
        keywords: ['multiplier', 'mpc', 'fiscal', 'calculate'],
        answer:
          'Using the formula 1 / (1 − MPC): if households spend 80% of extra income (MPC = 0.8), the spending multiplier is 1 / 0.2 = 5. A $10B increase in government spending could theoretically boost GDP by up to $50B (ignoring crowding out).'
      }
    ]
  },

  'mat-indian-const': {
    excerpts: [
      'Section 2: Article 14 ensures equality before law; Article 21 protects life & personal liberty.',
      'Section 4: Article 32 grants direct Supreme Court access via five constitutional writs.',
      'Section 5: Kesavananda Bharati (1973) established the Basic Structure Doctrine.'
    ],
    suggestedQuestions: [
      'Explain the 5 writs under Article 32',
      'What is the Golden Triangle of Fundamental Rights?',
      'Difference between Article 32 and Article 226?'
    ],
    qaPairs: [
      {
        keywords: ['writ', 'habeas', 'mandamus', 'certiorari', 'quo'],
        answer:
          'The 5 writs are: Habeas Corpus (release from unlawful detention), Mandamus (compel a public duty), Prohibition (stop a lower court exceeding jurisdiction), Certiorari (quash an order/transfer record), and Quo Warranto (question authority to hold public office).'
      },
      {
        keywords: ['golden', 'triangle', '14', '19', '21'],
        answer:
          'The Golden Triangle links Articles 14 (Equality), 19 (Freedoms), and 21 (Life & Liberty). After Maneka Gandhi (1978), any law restricting liberty under Article 21 must also pass the reasonableness and non-arbitrariness tests of Articles 14 and 19.'
      },
      {
        keywords: ['226', '32', 'high court', 'supreme court'],
        answer:
          'Article 32 applies only to Fundamental Rights and is itself a Fundamental Right (Supreme Court). Article 226 empowers High Courts to issue writs not just for Fundamental Rights, but also for any other legal right—making its subject scope wider.'
      }
    ]
  }
};
