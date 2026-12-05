/**
 * Sample Flashcards (Replaceable Data Module)
 * Backend integration point: Replace with Gemini-generated flashcards stored in Supabase.
 */

export const SAMPLE_FLASHCARDS = {
  'mat-neural-nets': [
    {
      id: 'fc-nn-1',
      tag: 'Core Concept',
      front: 'Why do neural networks require non-linear activation functions?',
      back: 'Without non-linearity (like ReLU or Sigmoid), any stack of linear layers mathematically collapses into a single linear transformation, unable to learn curved decision boundaries.',
      hint: 'Think about matrix multiplication of linear layers.'
    },
    {
      id: 'fc-nn-2',
      tag: 'Optimization',
      front: 'What exact role does Backpropagation play in training?',
      back: 'Backpropagation applies the calculus chain rule backward from the loss to compute ∂L/∂w for every weight. An optimizer (like SGD or Adam) then uses those gradients to update weights.',
      hint: 'Gradient computation vs. weight update.'
    },
    {
      id: 'fc-nn-3',
      tag: 'Activation',
      front: 'Define ReLU and explain why it helps deep networks.',
      back: 'ReLU(x) = max(0, x). Because its derivative is 1 for positive inputs, it avoids gradient saturation in the positive region and reduces vanishing gradients.',
      hint: 'Simple piecewise linear function.'
    },
    {
      id: 'fc-nn-4',
      tag: 'Hyperparameter',
      front: 'What happens if the Learning Rate (η) is too high vs. too low?',
      back: 'Too high causes weight updates to overshoot the minimum and diverge. Too low makes training painfully slow and prone to stalling.',
      hint: 'Step size along the negative gradient.'
    },
    {
      id: 'fc-nn-5',
      tag: 'Output Layer',
      front: 'When should you use Softmax at the output layer?',
      back: 'For mutually exclusive multi-class classification, Softmax converts raw logits into positive probabilities that sum to 1.',
      hint: 'Multi-class probability distribution.'
    },
    {
      id: 'fc-nn-6',
      tag: 'Initialization',
      front: 'Why can’t all weights in a neural network be initialized to zero?',
      back: 'Zero initialization creates symmetry: every neuron in a layer receives the exact same gradient and learns the exact same feature.',
      hint: 'Symmetry breaking.'
    }
  ],

  'mat-cellular-resp': [
    {
      id: 'fc-bio-1',
      tag: 'Stage 1',
      front: 'Where does glycolysis occur and what is its net ATP yield?',
      back: 'Glycolysis occurs in the cytosol (cytoplasm) without requiring oxygen, producing a net yield of 2 ATP and 2 NADH per glucose.',
      hint: 'Outside the mitochondria.'
    },
    {
      id: 'fc-bio-2',
      tag: 'Stage 3',
      front: 'What is the final electron acceptor in the Electron Transport Chain?',
      back: 'Molecular oxygen (O₂), which accepts electrons at Complex IV and combines with H⁺ ions to form water (H₂O).',
      hint: 'Why aerobic organisms breathe.'
    },
    {
      id: 'fc-bio-3',
      tag: 'Mechanism',
      front: 'How does ATP synthase generate ATP during chemiosmosis?',
      back: 'H⁺ ions flow down their electrochemical gradient from the intermembrane space back into the mitochondrial matrix through ATP synthase, driving phosphorylation of ADP to ATP.',
      hint: 'Proton-motive force.'
    },
    {
      id: 'fc-bio-4',
      tag: 'Stage 2',
      front: 'How many turns of the Krebs cycle occur per molecule of glucose?',
      back: 'Two turns—because one 6-carbon glucose produces two 3-carbon pyruvates, which convert into two Acetyl-CoA molecules.',
      hint: 'Count the pyruvates.'
    },
    {
      id: 'fc-bio-5',
      tag: 'Anaerobic',
      front: 'Why does fermentation occur when oxygen is absent?',
      back: 'To regenerate NAD⁺ from NADH so that glycolysis can continue producing 2 ATP per glucose even when the ETC is blocked.',
      hint: 'Glycolysis needs an oxidized electron carrier.'
    },
    {
      id: 'fc-bio-6',
      tag: 'Yield',
      front: 'Why does NADH yield more ATP than FADH₂ in the ETC?',
      back: 'NADH donates electrons to Complex I (pumping more H⁺ protons across the membrane), whereas FADH₂ enters later at Complex II.',
      hint: 'Entry complex difference.'
    }
  ],

  'mat-macroeconomics': [
    {
      id: 'fc-eco-1',
      tag: 'Policy Tools',
      front: 'What are Open Market Operations (OMO)?',
      back: 'The buying or selling of government bonds by a central bank to increase or decrease commercial bank reserves and steer short-term interest rates.',
      hint: 'Central bank liquidity tool.'
    },
    {
      id: 'fc-eco-2',
      tag: 'Inflation',
      front: 'Contrast Demand-Pull and Cost-Push inflation.',
      back: 'Demand-pull is driven by excess aggregate demand; cost-push stems from rising production costs or supply shocks (shifting SRAS left).',
      hint: 'AD shift vs. SRAS shift.'
    },
    {
      id: 'fc-eco-3',
      tag: 'Macro State',
      front: 'What is Stagflation?',
      back: 'A combination of stagnant/falling GDP, high unemployment, and rising inflation—typically triggered by an adverse supply shock.',
      hint: 'Stagnation + Inflation.'
    },
    {
      id: 'fc-eco-4',
      tag: 'Formula',
      front: 'State the Government Spending Multiplier formula.',
      back: 'Spending Multiplier = 1 / (1 − MPC), where MPC is the Marginal Propensity to Consume.',
      hint: 'Depends on MPC.'
    },
    {
      id: 'fc-eco-5',
      tag: 'Phillips Curve',
      front: 'How does the Long-Run Phillips Curve differ from the Short-Run curve?',
      back: 'The Short-Run Phillips Curve slopes downward (inflation-unemployment trade-off), while the Long-Run curve is vertical at the natural rate of unemployment (NAIRU).',
      hint: 'No permanent trade-off.'
    },
    {
      id: 'fc-eco-6',
      tag: 'Fiscal',
      front: 'What is "Crowding Out" in fiscal policy?',
      back: 'When increased government borrowing drives up real interest rates, partially reducing private sector investment spending.',
      hint: 'Interest rate side effect.'
    }
  ],

  'mat-indian-const': [
    {
      id: 'fc-law-1',
      tag: 'Article 32',
      front: 'Why is Article 32 called the "heart and soul" of the Constitution?',
      back: 'Because it guarantees citizens the fundamental right to move the Supreme Court directly via writs to enforce all other Fundamental Rights.',
      hint: 'Dr. B.R. Ambedkar’s remark.'
    },
    {
      id: 'fc-law-2',
      tag: 'Writs',
      front: 'Distinguish Habeas Corpus from Mandamus.',
      back: 'Habeas Corpus challenges unlawful detention ("produce the body"), whereas Mandamus commands a public official or body to perform a mandatory public duty.',
      hint: 'Detention vs. Public Duty.'
    },
    {
      id: 'fc-law-3',
      tag: 'Doctrine',
      front: 'What is the "Golden Triangle" of Fundamental Rights?',
      back: 'Articles 14 (Equality), 19 (Freedoms), and 21 (Life & Liberty) read together—established prominently in Maneka Gandhi v. Union of India (1978).',
      hint: 'Three interconnected Articles.'
    },
    {
      id: 'fc-law-4',
      tag: 'Jurisdiction',
      front: 'How does Article 226 differ from Article 32 in scope?',
      back: 'Article 226 empowers High Courts to issue writs for both Fundamental Rights and other legal rights, making it wider in subject scope than Article 32.',
      hint: 'High Court vs. Supreme Court.'
    },
    {
      id: 'fc-law-5',
      tag: 'Amendment',
      front: 'What did Kesavananda Bharati (1973) establish?',
      back: 'The Basic Structure Doctrine: Parliament can amend the Constitution, but cannot alter or destroy its basic structure.',
      hint: 'Limits on Article 368.'
    },
    {
      id: 'fc-law-6',
      tag: 'Writs',
      front: 'When is a writ of Quo Warranto issued?',
      back: 'To challenge the legality of a person holding a public office ("by what authority"), preventing usurpation of public posts.',
      hint: '"By what warrant/authority?"'
    }
  ]
};

