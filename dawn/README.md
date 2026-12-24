# First Light

**Can two tiny networks learn to describe creatures they have never seen, using a vocabulary neither was given?**

Open [First Light](https://signal-reef.leap-forward.ca/first-light.html) in any modern browser. The two teams run locally from their saved neural network weights. Select any of the nine animals, erase a pulse or switch to listeners from another run. Each team’s score updates across all nine animals. Keys 1–9 also select an animal.

![The same gold puffer triggers two interpretations in the browser demo](results/screen.png)

## A little experiment you can try

Start on run 9001, specimen 8. Two senders produce the same three symbols for a gold puffer with two pearls. One listener reconstructs a mint earfin. The other recognizes the puffer. Now toggle **Use listeners from run 9002**. The senders stay put. The meanings of their signals change in the hands of the new listeners.

How much does that matter? On the larger 64-creature reef, teams trained to use consistent roles averaged **99.8% correct with their own listeners** across all animals. Swapping listeners across runs dropped this to **1.54%**, close to the 1.56% expected from a uniform guess. The 127 perfectly communicating teams in this condition produced 127 different dictionaries spanning all six possible orders of the traits. The experiment used every ordered swap of distinct partners. [Partner swap measurements](results/crossplay.csv)

## What I gave the networks

In the [first game](../README.md), the two agents already shared a dictionary. Here both start with random weights and learn together. A sender receives three categorical inputs representing coat, body and pearl count. It sends three symbols. A listener predicts the three traits from those symbols alone.

In the final experiment, every training prompt specifies **only two traits**. For example, a prompt can give the coat and pearl count, leaving the body unspecified. The listener gets feedback only for the two traits shown. I also omit entire coat and body pairings from all practice. At test time the team has to communicate all three traits, including for those missing combinations.

The second team receives an extra learning signal. It compares training prompts that differ in one known trait. It pays a penalty if a trait affects several pulse positions, or if several traits compete for the same position. This supplies a strong preference for a grammar with one position per trait. The particular assignment and the symbols remain learned. No dictionary, translation pairs or prescribed ordering are supplied.

## What changed

The table reports exact recognition of animals containing the missing pairings. Each team trained on intact calls one third of the time. The other two thirds lost one random pulse. All test calls were intact. Weights and splits were matched by seed. The final column counts teams that got every animal right, including those outside the missing set.

| Animals | Partial training prompts | Missing test animals | Free choice | Consistent roles | Perfect teams with roles |
|---:|---:|---:|---:|---:|---:|
| 27 | 24 | 9 | 17.1% | 100% | 128/128 |
| 64 | 44 | 16 | 8.0% | 99.8% | 127/128 |
| 125 | 70 | 25 | 4.4% | 98.1% | 60/64 |
| 216 | 102 | 36 | 3.9% | 79.8% | 24/64 |

At 64 animals, the gain was **91.8 percentage points**, with a paired 95% bootstrap interval of 88.7 to 94.5 points. At 216 animals the sender struggled to keep its vocabulary distinct. The sender used about 189 of the 216 available calls on average. A reused call cannot identify both animals exactly. [Means](results/means.csv) · [Paired differences](results/contrasts.csv)

The 64-animal controls help explain the result.

| Extra pressure on the sender | Accuracy on the 16 missing combinations |
|---|---:|
| None | 8.0% |
| Discourage any change in the pulses | 3.6% |
| Encourage a single pulse change for each individual comparison | 17.4% |
| Discourage one trait from using several positions, across contexts | 6.6% |
| Discourage several traits from sharing a position, across contexts | 44.4% |
| Apply both constraints together | **99.8%** |
| Apply both after shuffling the labels for which trait changed | 0.1% |

The two constraints help together. A code can avoid overlap by dropping a trait entirely. This happened in some runs. The shuffled-label control also shows that the result uses knowledge of which trait changed. Weight 5 was chosen on eight pilot seeds. These controls use fixed strengths, so they compare the tested settings only.

## The result I nearly missed

The first task was easier than it appeared. I hid 16 complete animals while letting every possible pair of traits occur in training. With the ordinary communication objective and early exploration, the agents scored **31.0%** after training on 48 complete animals and **71.2%** after training on 48 partial descriptions. But the partial descriptions lowered average performance across the whole world from 76.0% to 70.5%. Training on both types raised whole-world performance to 85.9%.

In a fresh cohort I repeated the first split and also tried removing entire pairs. The partial-only result fell from **68.6% to 7.6%**. The harder split also has four fewer partial prompts. It revealed the boundary between putting together familiar pairs and handling a pairing that had never appeared at all. That failure led to the extra rule. The step-by-step record is in the [research journal](JOURNAL.md).

## Interpretation

This is an experiment about learning a small communication system with explicit traits and strong supervision. There is no visual perception, speech, natural language, independent reward learning or human study. The networks can receive joint gradient updates. The number of slots matches the number of traits and the number of symbols matches the number of values. These choices favor a compact solution. The experiment establishes neither a general theory of language nor priority for the technique.

Related work includes [Chaabouni and colleagues on compositionality and generalization](https://aclanthology.org/2020.acl-main.407/) and [Locatello and colleagues on learning from paired observations](https://proceedings.mlr.press/v119/locatello20a.html). Here the trait that changed is known, the signal is discrete, and the test removes specific trait pairings.

[Methods, source map and reproduction instructions](METHODS.md)
