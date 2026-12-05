/**
 * Sample Structured AI Notes (Replaceable Data Module)
 * Includes English, Hindi, and Marathi prepared sample previews.
 * Backend integration point: Replace with Gemini API structured output stored in Supabase.
 */

export const SAMPLE_NOTES = {
  'mat-neural-nets': {
    materialId: 'mat-neural-nets',
    translations: {
      en: {
        title: 'Neural Networks & Backpropagation',
        subtitle: 'Foundations of Deep Learning, Gradient Descent & Chain Rule Optimization',
        summary:
          'Artificial neural networks approximate complex non-linear functions by passing inputs through layers of weighted sums and activation functions. Training works by measuring prediction error with a loss function and propagating gradients backward through the network using the calculus chain rule so each weight updates in the direction that reduces error.',
        keyConcepts: [
          {
            term: 'Artificial Neuron (Perceptron)',
            detail:
              'Computes a weighted sum of inputs plus a bias term (z = w·x + b), then applies a non-linear activation function such as ReLU or Sigmoid.'
          },
          {
            term: 'Non-Linear Activation Functions',
            detail:
              'Without non-linearity (e.g., ReLU, GELU, Sigmoid), stacking multiple layers collapses into a single linear transformation.'
          },
          {
            term: 'Forward Propagation & Loss',
            detail:
              'Data flows from input layer to output layer to produce predictions, which are scored against ground truth using MSE or Cross-Entropy loss.'
          },
          {
            term: 'Backpropagation via Chain Rule',
            detail:
              'Computes exact partial derivatives ∂L/∂w efficiently in reverse topological order, reusing intermediate gradients across layers.'
          }
        ],
        definitions: [
          {
            term: 'Gradient Descent',
            definition:
              'An iterative first-order optimization algorithm that updates weights opposite to the gradient: w ← w − η · ∇L(w).'
          },
          {
            term: 'Learning Rate (η)',
            definition:
              'A hyperparameter controlling step size during parameter updates. Too high causes divergence; too low slows convergence.'
          },
          {
            term: 'Vanishing Gradient',
            definition:
              'A phenomenon where gradients shrink exponentially in early layers during backpropagation, often mitigated using ReLU and residual connections.'
          }
        ],
        examPoints: [
          'ReLU (max(0, x)) avoids saturation for positive inputs and converges faster than Sigmoid in deep hidden layers.',
          'Softmax converts raw logits into a probability distribution summing to 1 for multi-class classification.',
          'Backpropagation is not the optimizer itself—it computes gradients, while SGD or Adam performs the weight update.',
          'Always initialize weights symmetrically broken (e.g., Xavier or He initialization) so neurons learn distinct features.'
        ],
        quickRevision: [
          'Forward pass: Input → Weighted Sum + Bias → Activation → Prediction → Loss.',
          'Backward pass: Loss → ∂L/∂y → ∂L/∂z → ∂L/∂w using Chain Rule.',
          'Update step: w_new = w_old − η * (∂L/∂w).',
          'Key fixes for deep training: He init + ReLU + BatchNorm/LayerNorm + Residual skips.'
        ],
        highlightTerms: ['weighted sum', 'activation function', 'chain rule', 'ReLU', 'Gradient Descent', 'Softmax', 'Learning Rate']
      },
      hi: {
        title: 'न्यूरल नेटवर्क और बैकप्रोपगेशन (Sample Hindi Preview)',
        subtitle: 'डीप लर्निंग, ग्रेडिएंट डिसेंट और चेन रूल ऑप्टिमाइज़ेशन के मूल सिद्धांत',
        summary:
          'आर्टिफिशियल न्यूरल नेटवर्क इनपुट डेटा को वेटेड सम और नॉन-लीनियर एक्टिवेशन फंक्शन की परतों से गुजारकर जटिल पैटर्न सीखते हैं। प्रशिक्षण के दौरान लॉस फंक्शन से त्रुटि मापी जाती है और बैकप्रोपगेशन द्वारा चेन रूल की मदद से प्रत्येक वेट को अपडेट किया जाता है।',
        keyConcepts: [
          {
            term: 'आर्टिफिशियल न्यूरॉन (Perceptron)',
            detail: 'यह इनपुट के वेटेड सम और बायस (z = w·x + b) की गणना करके ReLU या Sigmoid एक्टिवेशन लागू करता है।'
          },
          {
            term: 'नॉन-लीनियर एक्टिवेशन फंक्शन',
            detail: 'यदि नॉन-लीनियरिटी न हो, तो कई लेयर्स केवल एक सिंगल लीनियर ट्रांसफॉर्मेशन बनकर रह जाती हैं।'
          },
          {
            term: 'बैकप्रोपगेशन और चेन रूल',
            detail: 'आउटपुट से इनपुट की ओर उल्टी दिशा में आंशिक अवकलज (∂L/∂w) निकालकर त्रुटि कम करने की दिशा तय की जाती है।'
          }
        ],
        definitions: [
          {
            term: 'ग्रेडिएंट डिसेंट (Gradient Descent)',
            definition: 'एक अनुकूलन विधि जो लॉस को कम करने के लिए ग्रेडिएंट की विपरीत दिशा में वेट अपडेट करती है।'
          },
          {
            term: 'लर्निंग रेट (η)',
            definition: 'वेट अपडेट के कदम का आकार तय करने वाला हाइपरपैरामीटर।'
          }
        ],
        examPoints: [
          'ReLU (max(0, x)) गहरी लेयर्स में वैनिशिंग ग्रेडिएंट समस्या को कम करता है।',
          'मल्टी-क्लास वर्गीकरण के आउटपुट में Softmax का उपयोग होता है।',
          'बैकप्रोपगेशन ग्रेडिएंट निकालता है, जबकि SGD या Adam वेट अपडेट करते हैं।'
        ],
        quickRevision: [
          'फॉरवर्ड पास: इनपुट → वेटेड सम → एक्टिवेशन → लॉस।',
          'बैकवर्ड पास: चेन रूल से ग्रेडिएंट की गणना।',
          'अपडेट नियम: w_new = w_old − η * (∂L/∂w)।'
        ],
        highlightTerms: ['चेन रूल', 'ReLU', 'ग्रेडिएंट डिसेंट', 'Softmax']
      },
      mr: {
        title: 'न्यूरल नेटवर्क्स आणि बॅकप्रोपगेशन (Sample Marathi Preview)',
        subtitle: 'डीप लर्निंग, ग्रेडियंट डिसेंट आणि चेन रूल ऑप्टिमायझेशन',
        summary:
          'न्यूरल नेटवर्क्स इनपुट डेटावर वेटेड बेरीज आणि नॉन-लिनियर ॲक्टिव्हेशन फंक्शन्स वापरून क्लिष्ट पॅटर्न्स शिकतात. लॉस फंक्शनद्वारे त्रुटी मोजली जाते आणि बॅकप्रोपगेशनमध्ये चेन रूल वापरून वेट्स अपडेट केले जातात.',
        keyConcepts: [
          {
            term: 'आर्टिफिशियल न्यूरॉन',
            detail: 'इनपुटची वेटेड बेरीज व बायस (z = w·x + b) मोजून ReLU किंवा Sigmoid ॲक्टिव्हेशन लागू करते.'
          },
          {
            term: 'बॅकप्रोपगेशन आणि चेन रूल',
            detail: 'आउटपुटकडून मागे येत प्रत्येक वेटचा ग्रेडियंट (∂L/∂w) कार्यक्षमतेने मोजला जातो.'
          }
        ],
        definitions: [
          {
            term: 'ग्रेडियंट डिसेंट',
            definition: 'त्रुटी कमी करण्यासाठी ग्रेडियंटच्या विरुद्ध दिशेने वेट्स बदलणारी ऑप्टिमायझेशन पद्धत.'
          }
        ],
        examPoints: [
          'ReLU मुळे खोल नेटवर्क्समध्ये व्हॅनिशिंग ग्रेडियंटची समस्या कमी होते.',
          'मल्टी-क्लास वर्गीकरणासाठी Softmax फंक्शन वापरतात.'
        ],
        quickRevision: [
          'फॉरवर्ड पास → लॉस मोजणे → बॅकप्रोपगेशन → वेट अपडेट.',
          'फॉर्म्युला: w_new = w_old − η * (∂L/∂w).'
        ],
        highlightTerms: ['चेन रूल', 'ReLU', 'ग्रेडियंट डिसेंट', 'Softmax']
      }
    }
  },

  'mat-cellular-resp': {
    materialId: 'mat-cellular-resp',
    translations: {
      en: {
        title: 'Cellular Respiration & ATP Synthesis',
        subtitle: 'Aerobic Catabolism: Glycolysis, Krebs Cycle & Oxidative Phosphorylation',
        summary:
          'Cellular respiration is the set of metabolic reactions that convert biochemical energy from glucose into adenosine triphosphate (ATP), releasing CO₂ and H₂O as byproducts. Under aerobic conditions, one molecule of glucose yields roughly 30–32 ATP across three interconnected stages.',
        keyConcepts: [
          {
            term: 'Stage 1: Glycolysis (Cytosol)',
            detail:
              'Breaks 6-carbon glucose into two 3-carbon pyruvate molecules. Net yield: 2 ATP (substrate-level phosphorylation) and 2 NADH. Occurs without oxygen.'
          },
          {
            term: 'Stage 2: Pyruvate Oxidation & Krebs Cycle (Mitochondrial Matrix)',
            detail:
              'Pyruvate converts to Acetyl-CoA, entering the Citric Acid Cycle. Per glucose (2 turns), yields 2 ATP, 6 NADH, 2 FADH₂, and releases 4 CO₂ (plus 2 CO₂ from link reaction).'
          },
          {
            term: 'Stage 3: Electron Transport Chain & Chemiosmosis (Inner Mitochondrial Membrane)',
            detail:
              'NADH and FADH₂ donate high-energy electrons through Complexes I–IV, pumping H⁺ into the intermembrane space. H⁺ flows back through ATP synthase to generate ~26–28 ATP.'
          }
        ],
        definitions: [
          {
            term: 'Oxidative Phosphorylation',
            definition:
              'ATP synthesis driven by the redox reactions of the electron transport chain and the proton-motive force across the inner mitochondrial membrane.'
          },
          {
            term: 'Final Electron Acceptor',
            definition:
              'Molecular oxygen (O₂), which combines with electrons and protons at Complex IV to form water (H₂O).'
          },
          {
            term: 'Substrate-Level Phosphorylation',
            definition:
              'Direct enzymatic transfer of a phosphate group from a phosphorylated substrate to ADP, seen in glycolysis and the Krebs cycle.'
          }
        ],
        examPoints: [
          'Overall balanced equation: C₆H₁₂O₆ + 6 O₂ → 6 CO₂ + 6 H₂O + ~30–32 ATP.',
          'Glycolysis occurs in the cytoplasm and is universal to both aerobic and anaerobic organisms.',
          'Without O₂, the ETC stalls, forcing cells into fermentation solely to regenerate NAD⁺ for glycolysis.',
          'NADH enters at Complex I (pumping more H⁺) whereas FADH₂ enters at Complex II, yielding slightly fewer ATP per molecule.'
        ],
        quickRevision: [
          'Locations: Glycolysis = Cytosol | Krebs = Matrix | ETC = Cristae (Inner Membrane).',
          'Net ATP per glucose: Glycolysis (2) + Krebs (2) + ETC (~26–28) = ~30–32 ATP.',
          'Oxygen is consumed ONLY at the end of the ETC (Complex IV).'
        ],
        highlightTerms: ['Glycolysis', 'NADH', 'ATP synthase', 'Oxidative Phosphorylation', 'Krebs', 'oxygen']
      },
      hi: {
        title: 'कोशिकीय श्वसन और ATP संश्लेषण (Sample Hindi Preview)',
        subtitle: 'ग्लाइकोलाइसिस, क्रेब्स चक्र और ऑक्सीडेटिव फॉस्फोराइलेशन',
        summary:
          'कोशिकीय श्वसन वह चयापचय प्रक्रिया है जिसमें ग्लूकोज़ से रासायनिक ऊर्जा को ATP में बदला जाता है। ऑक्सीजन की उपस्थिति में एक ग्लूकोज़ अणु से लगभग 30–32 ATP प्राप्त होते हैं।',
        keyConcepts: [
          {
            term: 'ग्लाइकोलाइसिस (कोशिकाद्रव्य)',
            detail: 'ग्लूकोज़ को दो पाइरूवेट अणुओं में तोड़ता है और 2 ATP तथा 2 NADH बनाता है।'
          },
          {
            term: 'क्रेब्स चक्र (माइटोकॉन्ड्रियल मैट्रिक्स)',
            detail: 'एसिटाइल-CoA के ऑक्सीकरण से NADH, FADH₂ और CO₂ उत्पन्न होते हैं।'
          }
        ],
        definitions: [
          {
            term: 'अंतिम इलेक्ट्रॉन ग्राही',
            definition: 'ऑक्सीजन (O₂), जो इलेक्ट्रॉन और प्रोटॉन के साथ मिलकर जल (H₂O) बनाती है।'
          }
        ],
        examPoints: [
          'ग्लाइकोलाइसिस ऑक्सीजन के बिना भी हो सकता है।',
          'ATP सिंथेज़ प्रोटॉन ग्रेडिएंट का उपयोग करके ATP बनाता है।'
        ],
        quickRevision: [
          'कुल शुद्ध लाभ: लगभग 30–32 ATP प्रति ग्लूकोज़ अणु।',
          'ऑक्सीजन की आवश्यकता इलेक्ट्रॉन ट्रांसपोर्ट चेन के अंतिम चरण में होती है।'
        ],
        highlightTerms: ['ATP', 'ग्लाइकोलाइसिस', 'ऑक्सीजन', 'NADH']
      },
      mr: {
        title: 'पेशीय श्वसन आणि ATP निर्मिती (Sample Marathi Preview)',
        subtitle: 'ग्लायकोलिसिस, क्रेब्स चक्र आणि ऑक्सिडेटिव्ह फॉस्फोरिलेशन',
        summary:
          'पेशीय श्वसनामध्ये ग्लुकोजमधील ऊर्जेचे रूपांतर ATP मध्ये केले जाते. ऑक्सिजनच्या उपस्थितीत एका ग्लुकोज रेणूपासून सुमारे ३०–३२ ATP तयार होतात.',
        keyConcepts: [
          {
            term: 'ग्लायकोलिसिस',
            detail: 'पेशीद्रव्यात होणारी प्रक्रिया ज्यात २ निव्वळ ATP आणि २ NADH तयार होतात.'
          },
          {
            term: 'क्रेब्स चक्र',
            detail: 'मायटोकॉन्ड्रियाच्या मॅट्रिक्समध्ये घडते आणि NADH व FADH₂ तयार करते.'
          }
        ],
        definitions: [
          {
            term: 'अंतिम इलेक्ट्रॉन स्वीकारणारा',
            definition: 'ऑक्सिजन (O₂) इलेक्ट्रॉन आणि प्रोटॉनशी संयोग होऊन पाणी (H₂O) तयार करतो.'
          }
        ],
        examPoints: [
          'ग्लायकोलिसिससाठी ऑक्सिजन आवश्यक नसतो.',
          'ATP सिंथेझद्वारे चेमिऑस्मॉसिस प्रक्रियेत सर्वाधिक ATP तयार होतात.'
        ],
        quickRevision: [
          'एकूण ATP: ~३०–३२ प्रति ग्लुकोज.',
          'स्थान: ग्लायकोलिसिस = सायटोसोल | ETC = मायटोकॉन्ड्रियल इनर मेम्ब्रेन.'
        ],
        highlightTerms: ['ATP', 'ग्लायकोलिसिस', 'ऑक्सिजन']
      }
    }
  },

  'mat-macroeconomics': {
    materialId: 'mat-macroeconomics',
    translations: {
      en: {
        title: 'Macroeconomic Policy & Inflation',
        subtitle: 'Monetary Policy, Fiscal Stimulus, AD-AS Equilibrium & Phillips Curve',
        summary:
          'Macroeconomic policy stabilizes output, employment, and price levels over the business cycle. Central banks deploy monetary policy (interest rates, open market operations) while governments adjust fiscal policy (spending, taxation) to shift aggregate demand without triggering runaway inflation.',
        keyConcepts: [
          {
            term: 'Expansionary vs. Contractionary Monetary Policy',
            detail:
              'Cutting policy rates increases money supply and investment during recessions; raising rates cools overheating demand and anchors inflation expectations.'
          },
          {
            term: 'Fiscal Policy & Multiplier Effect',
            detail:
              'Government spending injects direct demand into GDP, amplified by the spending multiplier 1 / (1 − MPC), though high deficits may cause crowding out.'
          },
          {
            term: 'Demand-Pull vs. Cost-Push Inflation',
            detail:
              'Demand-pull arises from excess aggregate demand ("too much money chasing too few goods"); cost-push arises from supply shocks like energy price spikes (causing stagflation).'
          }
        ],
        definitions: [
          {
            term: 'Stagflation',
            definition:
              'A challenging macroeconomic state combining stagnant economic growth, high unemployment, and rising inflation—typically triggered by adverse supply shocks.'
          },
          {
            term: 'Open Market Operations (OMO)',
            definition:
              'Buying or selling government bonds by the central bank to expand or contract commercial bank reserves and influence short-term interest rates.'
          }
        ],
        examPoints: [
          'Spending multiplier = 1 / (1 − MPC), whereas tax multiplier = −MPC / (1 − MPC).',
          'In the short run, the Phillips Curve shows an inverse trade-off between unemployment and inflation; in the long run, it is vertical at the natural rate of unemployment (NAIRU).',
          'Monetary policy has shorter implementation lags than fiscal policy, which requires legislative approval.'
        ],
        quickRevision: [
          'Recession fix: Lower rates / Buy bonds / Increase gov spending / Cut taxes.',
          'Inflation fix: Raise rates / Sell bonds / Cut gov spending / Raise taxes.',
          'Supply shock shifts SRAS left → higher prices AND lower real GDP.'
        ],
        highlightTerms: ['Monetary Policy', 'Fiscal Policy', 'Stagflation', 'Phillips Curve', 'MPC', 'Open Market Operations']
      },
      hi: {
        title: 'समष्टि आर्थिक नीति और मुद्रास्फीति (Sample Hindi Preview)',
        subtitle: 'मौद्रिक नीति, राजकोषीय नीति और फिलिप्स वक्र',
        summary:
          'केंद्रीय बैंक ब्याज दरों और खुले बाजार की क्रियाओं (OMO) से मौद्रिक नीति चलाते हैं, जबकि सरकार कर और व्यय के माध्यम से राजकोषीय नीति का उपयोग करके आर्थिक स्थिरता बनाए रखती है।',
        keyConcepts: [
          { term: 'मांग-जनित बनाम लागत-जनित मुद्रास्फीति', detail: 'अत्यधिक मांग से डिमांड-पुल और सप्लाई शॉक से कॉस्ट-पुश महंगाई होती है।' }
        ],
        definitions: [
          { term: 'स्टैगफ्लेशन (Stagflation)', detail: 'धीमी आर्थिक वृद्धि, उच्च बेरोजगारी और उच्च मुद्रास्फीति की एक साथ स्थिति।' }
        ],
        examPoints: [
          'दीर्घकाल में फिलिप्स वक्र बेरोजगारी की प्राकृतिक दर पर ऊर्ध्वाधर होता है।'
        ],
        quickRevision: [
          'मंदी में ब्याज दरें घटाई जाती हैं; महंगाई में ब्याज दरें बढ़ाई जाती हैं।'
        ],
        highlightTerms: ['मुद्रास्फीति', 'स्टैगफ्लेशन', 'OMO']
      },
      mr: {
        title: 'समष्टी आर्थिक धोरण आणि चलनवाढ (Sample Marathi Preview)',
        subtitle: 'मौद्रिक धोरण, राजकोषीय धोरण आणि फिलिप्स वक्र',
        summary:
          'मध्यवर्ती बँका व्याजदर व खुल्या बाजारातील व्यवहारांद्वारे मौद्रिक धोरण राबवतात, तर सरकार कर आणि खर्चाद्वारे राजकोषीय समतोल साधते.',
        keyConcepts: [
          { term: 'स्टॅगफ्लेशन', detail: 'मंदावलेली वाढ, बेरोजगारी आणि उच्च चलनवाढ एकत्र येण्याची स्थिती.' }
        ],
        definitions: [
          { term: 'ओपन मार्केट ऑपरेशन्स', detail: 'बँकिंग प्रणालीतील तरलता नियंत्रित करण्यासाठी सरकारी रोख्यांची खरेदी-विक्री.' }
        ],
        examPoints: [
          'दीर्घकाळात फिलिप्स वक्र नैसर्गिक बेरोजगारी दरावर उभा (vertical) असतो.'
        ],
        quickRevision: [
          'महागाई नियंत्रणासाठी व्याजदर वाढवले जातात.'
        ],
        highlightTerms: ['चलनवाढ', 'स्टॅगफ्लेशन']
      }
    }
  },

  'mat-indian-const': {
    materialId: 'mat-indian-const',
    translations: {
      en: {
        title: 'Constitutional Law & Fundamental Rights',
        subtitle: 'Part III (Articles 12–35): Equality, Freedoms & Judicial Remedies',
        summary:
          'Part III of the Constitution guarantees enforceable Fundamental Rights that protect individuals against arbitrary state action. Courts uphold these rights through judicial review and five constitutional writs under Article 32 and Article 226.',
        keyConcepts: [
          {
            term: 'Right to Equality (Articles 14–18)',
            detail:
              'Article 14 guarantees equality before law and equal protection of laws, permitting reasonable classification while prohibiting arbitrary discrimination.'
          },
          {
            term: 'Right to Freedom & Personal Liberty (Articles 19–22)',
            detail:
              'Article 19 protects speech, assembly, and movement subject to reasonable restrictions; Article 21 protects life and personal liberty according to "procedure established by law" (interpreted as fair, just, and reasonable).'
          },
          {
            term: 'Right to Constitutional Remedies (Article 32)',
            detail:
              'Empowers citizens to directly approach the Supreme Court for enforcement of Fundamental Rights via Habeas Corpus, Mandamus, Prohibition, Certiorari, and Quo Warranto.'
          }
        ],
        definitions: [
          {
            term: 'Habeas Corpus',
            definition:
              'Literally "to have the body of"—a writ issued to examine the legality of a person’s detention and order immediate release if unlawful.'
          },
          {
            term: 'Basic Structure Doctrine',
            definition:
              'Established in Kesavananda Bharati (1973), holding that Parliament cannot amend the essential features of the Constitution.'
          }
        ],
        examPoints: [
          'Dr. B.R. Ambedkar called Article 32 the "heart and soul" of the Constitution.',
          'Under Article 21 (Maneka Gandhi case, 1978), any law depriving liberty must be fair, just, and reasonable—aligning Articles 14, 19, and 21 (Golden Triangle).',
          'Article 226 gives High Courts broader writ jurisdiction than Article 32 (covers both Fundamental Rights and other legal rights).'
        ],
        quickRevision: [
          '5 Writs: Habeas Corpus, Mandamus, Prohibition, Certiorari, Quo Warranto.',
          'Golden Triangle: Articles 14 + 19 + 21.',
          'Art. 17 abolishes untouchability; Art. 21A guarantees Right to Education (6–14 yrs).'
        ],
        highlightTerms: ['Article 14', 'Article 21', 'Article 32', 'Habeas Corpus', 'Basic Structure', 'Golden Triangle']
      },
      hi: {
        title: 'संवैधानिक कानून और मौलिक अधिकार (Sample Hindi Preview)',
        subtitle: 'भाग III (अनुच्छेद 12–35): समानता, स्वतंत्रता और संवैधानिक उपचार',
        summary:
          'संविधान का भाग III नागरिकों को राज्य की मनमानी कार्रवाई से बचाने के लिए प्रवर्तनीय मौलिक अधिकार प्रदान करता है। अनुच्छेद 32 के तहत सर्वोच्च न्यायालय पाँच रिट जारी कर सकता है।',
        keyConcepts: [
          { term: 'समानता का अधिकार (अनुच्छेद 14–18)', detail: 'विधि के समक्ष समता और विधियों का समान संरक्षण।' },
          { term: 'जीवन और व्यक्तिगत स्वतंत्रता (अनुच्छेद 21)', detail: 'निष्पक्ष और न्यायसंगत प्रक्रिया के बिना किसी के जीवन या स्वतंत्रता का हनन नहीं।' }
        ],
        definitions: [
          { term: 'बंदी प्रत्यक्षीकरण (Habeas Corpus)', detail: 'अवैध हिरासत से व्यक्ति को मुक्त कराने के लिए जारी की जाने वाली रिट।' }
        ],
        examPoints: [
          'डॉ. भीमराव अंबेडकर ने अनुच्छेद 32 को संविधान का "हृदय और आत्मा" कहा।',
          'स्वर्णिम त्रिभुज (Golden Triangle): अनुच्छेद 14, 19 और 21।'
        ],
        quickRevision: [
          'पाँच रिट: बंदी प्रत्यक्षीकरण, परमादेश, प्रतिषेध, उत्प्रेषण, अधिकार पृच्छा।'
        ],
        highlightTerms: ['अनुच्छेद 32', 'अनुच्छेद 21', 'स्वर्णिम त्रिभुज']
      },
      mr: {
        title: 'घटनात्मक कायदा आणि मूलभूत हक्क (Sample Marathi Preview)',
        subtitle: 'भाग III (कलम १२–३५): समता, स्वातंत्र्य आणि घटनात्मक उपाय',
        summary:
          'भारतीय संविधानाचा भाग III नागरिकांना न्यायप्रविष्ट मूलभूत हक्क देतो. कलम ३२ अन्वये सर्वोच्च न्यायालय आणि कलम २२६ अन्वये उच्च न्यायालय रिट जारी करू शकते.',
        keyConcepts: [
          { term: 'समतेचा हक्क (कलम १४–१८)', detail: 'कायद्यासमोर समानता आणि कायद्याचे समान संरक्षण.' },
          { term: 'जीवित व व्यक्तिगत स्वातंत्र्य (कलम २१)', detail: 'न्याय्य आणि वाजवी प्रक्रियेशिवाय स्वातंत्र्य हिरावून घेता येत नाही.' }
        ],
        definitions: [
          { term: 'हेबिअस कॉर्पस (Habeas Corpus)', detail: 'बेकायदेशीर अटकेविरुद्ध जारी केलेला रिट आदेश.' }
        ],
        examPoints: [
          'डॉ. बाबासाहेब आंबेडकर यांनी कलम ३२ ला संविधानाचा "आत्मा आणि हृदय" म्हटले.',
          'सुवर्ण त्रिकोण: कलम १४, १९ आणि २१.'
        ],
        quickRevision: [
          '५ रिट्स: हेबिअस कॉर्पस, मँडामस, प्रोहिबिशन, सर्टिओरारी, क्वो वॉरंटो.'
        ],
        highlightTerms: ['कलम ३२', 'कलम २१', 'हेबिअस कॉर्पस']
      }
    }
  }
};

