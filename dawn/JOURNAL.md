# First Light · notebook

## 1 · What was given away in Signal Reef?

The original game gave the agents a perfect private dictionary. It tested how they restructure it. What happens when neither agent knows any words? Can an animal they have **never** discussed trigger the right response? And does switching the damaged radio still help?

I want to keep the three pulses, three traits and two world sizes. Use a small neural sender and a separate neural receiver. The sender chooses each pulse independently given the whole animal, with every pulse allowed to depend on every trait. Average the loss over the finite channel directly to avoid any continuous side channel. Train both partners jointly by gradient descent. Give both the bias of separate traits, with no assignment from positions to traits. Keep the held-out animals out of the loss entirely.

I will test intact communication after learning on an intact channel, whole-call loss, gaps, fragments, a constant mean of gaps and fragments, and a balanced random shuffle of those two objectives. In the damaged conditions, give the pair a clean line on one third of occasions so even the gaps receiver can practice decoding intact calls. Each damaged condition now delivers 7/3 pulses on average. The clear control transmits all three. Prediction before the pilot: fragments will help on unfamiliar combinations, and the shuffle advantage over the mean will be smaller for gradients than for greedy swaps.

Use a balanced slice of the cube as the hidden set. For each start, independently permute the values of the three traits and hide precisely those triples whose relabeled sum is zero modulo q. Each pair of trait values occurs once among the hidden animals. Run a CPU pilot first to check training and diagnose collapse. Compare against a full-exposure control and report failures alongside the successes.

## 2 · CPU exploration, seeds 31–38

The ordinary networks could not even communicate about all familiar animals. In the larger world with a clear channel they recognized 76.6% of practiced triples and 14.8% of withheld ones. A declining bonus for high sender entropy fixed much of the first problem. At initial weight 1 on the same clear channel, familiar accuracy reached 99.0% while novel accuracy fell to zero. Encouraging a broad vocabulary and removing the hidden activation were also inconsistent. The output files for these probes are in results.

I tried blanking one or two traits in extra practice examples. This suggested an unexpected alternative. What if they only ever described two traits at once, with no penalty for their answer to the third? In the 64-animal pilot, the gaps arm under this rule, with entropy weight 1, recognized 77.3% of all complete triples, two of eight seeds perfectly. The baseline was much worse. This is a hypothesis found during exploration. It needs a fresh comparison.

## 3 · Main comparison plan before the new starts

Use 128 new paired starts, 7001–7128, in each size. Same initial network weights across treatments within a start, 600 full-batch Adam steps. The main outcome is exact recognition of the 16 withheld complete animals in the 64-animal world, testing with intact calls. Compare training on the 48 remaining triples to training on 48 two-trait prompts, either (a) ignoring the unknown trait in the loss or (b) asking for a uniform prediction for it. Use the gaps channel and sender entropy weight 1 as the focal comparison because of the pilot. Report all six radios. In the two-trait condition, all 64 complete triples are unfamiliar. Also report the full-cube result for this condition.

Use the same comparison in the 27-animal world with the caveat that 27 two-trait prompts vs 18 complete animals differ in count. Also run full exposure, zero entropy weight, mixed partial and complete practice, and single-trait prompts. Report paired differences over seeds and raw guesses, including failed dictionaries. This is exploratory research. The terms 'seen' and 'hidden' in raw outputs always mean the two reference subsets, regardless of training treatment.

## 4 · What changed and the next control

The 13,824-pair GPU run took 29.469 seconds. With q=4 and gaps, training on 48 partial descriptions reached 71.2% on the 16 reference animals versus 31.0% when training on the other 48 complete animals. The partial-only model was worse over the whole cube (70.5% vs 76.0%). A uniform penalty on the unknown trait cut transfer to 35.7%. Mixing partials and triples reached 85.9% over the cube. This suggests specialization to familiar triples competes with transfer. The old shuffle vs mix story is far less striking here.

Two concerns. First, the Latin holdout contains no unseen *pairs* of traits. Second, training only on pairs leaves some room for a final stage using the familiar triples. For new seeds 8001–8128, keep q=4 and the same six radio conditions. Repeat the balanced split and add a harder split hiding an entire one-to-one matching between coat and body (all four values of the third trait). For that split, exclude all four hidden coat-body pairs when forming two-trait prompts. Build the prompts directly by projecting the 48 visible triples. Compare triplets, pairs alone, an equal blend, 300 steps on pairs then 300 steps on triples and the reverse order. In the ordered runs the entropy schedule is global, so the first task gets more of it. Add strict alternation as another matched-count control. Compare exact held-out accuracy, training-set accuracy and whole-cube performance. Check whether the pair effect survives the harder split and whether fine-tuning restores familiar accuracy while preserving transfer.

## 5 · A much harder test

On fresh starts the two-trait gaps treatment recovered 68.6% of the balanced unseen triples, but only 7.6% on the blocked split. Complete examples alone reached 0.7% on that split. Starting with partials and finishing with triples helped recover familiar accuracy but did not solve this. The previous 71.2% depended heavily on having practiced every pair.

I want to try a deliberately stronger assumption. If you change one known trait while leaving the other known trait alone, penalize changes spread across several pulses. No trait has an assigned pulse. Test whether this preference can overcome the missing pairs. Keep the partial prompts, reward, optimizer and radio unchanged. This is explicit pressure for a simpler code. It would be misleading to call it spontaneous. Only compare pairs of actual observed training prompts. Try several strengths on the original pilot seeds. Include the ordinary two-trait condition and a penalty for total change as controls.

## 6 · Local changes vs global roles

The local penalty was disappointing on eight pilot seeds. It lets a different pulse carry the same trait in every context. I tried averaging the changes by which trait was altered first. This gives a 3 by 3 table of how much each pulse responds to each trait. Penalize overlap within a row and within a column. This puts a strong preference for one trait per pulse into the objective while leaving the particular assignment and vocabulary free. At weight 5 or 20, all eight pilot starts succeeded perfectly on both blocked worlds, every radio. A result that clean deserves a skeptical follow-up.

For seeds 9001–9128 compare the ordinary partial prompt training to the combined penalty at weight 5, a per-example penalty at the same weight, a penalty on total movement (0.05 from the earlier pilot), either half of the combined penalty alone, and grouping the changes under shuffled trait labels. Keep the whole missing pair split and the six radios from the previous experiment. Try sizes 5 and 6 as a stress test on 64 starts (10001–10064). Check exact accuracy, collisions and whether the inferred vocabulary is actually a permutation per position. Save weights for the first twelve small pairs to run in a browser. Correctness uses argmax at each pulse and trait, with clear transmission.

## 7 · The hint that worked

With fresh starts and the gaps radio, the combined rule produced 128/128 perfect teams on the small reef, 127/128 at 64 animals, 60/64 at 125 and 24/64 at 216. On the 64-animal reef, test accuracy was 8.0% without the rule, 17.4% with the local comparison, 6.6% and 44.4% with the two halves in isolation, 99.8% with both and 0.1% when the grouping labels were shuffled. This uses a strong structural prior and the true changed trait. It is a very different learning setup from the first game.

The most interesting question after seeing the result was whether the different teams discovered the same code. I computed every exchange of listeners across independently initialized runs. In the 64-animal gaps condition, recognition on all animals fell from 99.8% with the original partner to 1.54% with another. The 127 perfect teams used every ordering of the three traits and all 127 dictionaries were different. The browser lets you make the swap.

## 8 · What the browser really does

The file embeds trained matrices and biases from the first 12 starts in the 27-animal gaps condition. Two forward passes turn one-hot traits into pulse IDs and the pulse IDs back into traits. Erased pulses have a zero vector. User choices stay on the machine. I independently checked 2,592 browser outputs against NumPy, including each possible erased position. The game has no access to ground truth inside the listener.

I also enumerated erasures and all 27 possible calls directly for a tiny batch. The expected loss and gradients on both sides agreed with the fast implementation within 1e-12 in double precision. Running one pair alongside another left its training unchanged within the test tolerance. A second run of the final training code on the RTX 3080 reproduced all 35,328 records, including the saved weights and snapshots where present, after filling in the default metadata flags added between experiments.

## 9 · An example worth remembering

Run 9001 on the small reef has a surprising detail. Both senders use peak, wave, ring for the two-pearl gold puffer. The listeners disagree about what it means. When I borrowed the listener from run 9002 instead, the regular sender’s success on the nine hidden animals fell from nine to three. That is why I added the guest-listener control. It is possible to share a grammar and still need a translator.
