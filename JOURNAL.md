# Signal Reef · field notebook

## 01 · The wager

Can two radios that lose the same number of symbols produce different dialects? I want the player to be able to sit in for one of the agents. A perfect score between old friends tells us very little about that.

I read [Chaabouni et al.](https://aclanthology.org/2020.acl-main.407/) on transfer to new learners, [Li and Bowling](https://arxiv.org/abs/1906.02403) on replacing listeners, and [Noise May Drown Out Words but Foster Compositionality](https://aclanthology.org/2025.ijcnlp-long.168/) on erasure and deletion. Noise helping structure has precedents. I want to isolate the *distribution* of damage at equal capacity, equal mean loss, and equal optimal reward, then hand the result to a stranger.

## 02 · Design before the pilot

Three traits, q possible values each, three ordered pulses of q possible types. Constrain the sender to a one-to-one dictionary, initially random. The receiver learns by recording every clean demonstration once and samples uniformly from the entries consistent with what arrives. The sender proposes a swap, the listener relearns, the pair keeps changes that increase the expected number of traits they get right, with neutral moves allowed. This isolates the organization of a working vocabulary. It assumes the partners can already coordinate.

- Blackout loses the entire call one time in three.
- Gaps always lose exactly one pulse, chosen uniformly.
- Fragments deliver half the calls intact. On the other half only one pulse survives, chosen uniformly.

Each delivers two pulses on average. Under an exact animal reward every dictionary ties within each channel. Under trait credit each channel can reach the same ceiling with a dictionary that assigns each position a different trait. My guess is that fragments will find these dictionaries more often because a single pulse is tested alone. Test all three with greedy swaps first, then check sensitivity to exploration. Check transfer on unseen combinations with a separate learner. Keep the game playable offline. No human results until someone actually plays.

## 03 · Pilot and analysis plan

Exploratory NumPy simulation (128 starts per size, stream seed 23, 10,000 proposed swaps, including self-swaps). At q=3, fragments reached 27 perfect dictionaries vs 19 for gaps, but gaps preserved more one-trait transitions on average (80.6% vs 72.5%). At q=4 neither channel reached perfection. This was unexpected. Count everyday successes separately from jackpots. The pilot used different swaps for each channel. The main run below pairs starts and proposals.

Before running the main comparison, I chose:
- 256 new starts per size (3,4), 24 times the number of distinct swaps, drawn with replacement. Primary outcome is exact reconstruction of previously unseen animals by a new listener after 3q random demonstrations. It assumes independent traits and searches over assignments of pulse positions to traits, learning the symbol mappings from the demonstrations. Secondary checks include a nearest-example learner, sample-size curves, and the fraction of completely systematic dictionaries. Report paired differences across starts. Bot results only.
- Compare blackout, gaps, fragments, a stationary 50/50 mixture, and both orders of a half-time channel change. Test the idea that switching might free a trapped pair by changing which swaps count as improvements. Each swap is scored in expectation for its active channel. A stationary mixture takes the mean of the two objectives.
- Separately try allowing some downhill moves early. Use a pilot to set temperature before the main run. Track the best dialects for play, but never use their scores as estimates of the average.

## 04 · Temperature check

On seeds 1–32, I tried initial temperatures 0, 0.3, 0.6, 1, 2 times the RMS initial swap gain in each landscape. The schedule cools linearly over 80% of the proposals then accepts only neutral or improving moves. I picked 0.6 because fragments did particularly well there (22/32 and 26/32 perfect for q=3 and 4). That choice favors fragments. Report the entire temperature sweep as a sensitivity check on new starts. Use seeds 1001–1256, and 16 demonstration orders per start shared between treatments. Use 0 and 0.6 for the full transfer evaluation.

## 05 · First read and a follow-up

At greedy q=4 the new grammar learner got 48.9% (fragments then gaps), 39.3% (reverse order), 24.9% (stationary mixture). At q=3 it got 63.2%, 54.8%, 37.3%. At heat 0.6, fragments and fragments-first were practically tied on transfer. So switching is not necessary if the search explores. Why was the mixture so poor?

Hypothesis: when most proposed swaps are bad, sideways moves matter. A blend may resolve ties and cut off routes out. On **new seeds 2001–2256**, compare the usual greedy rule with (i) rejecting all ties, (ii) allowing a tie only if the other channel does not get worse (an infinitesimal secondary objective), and (iii) accepting a fixed fraction of ties at random. Use the same number of proposals. Check the edge score, frequency of perfect dialects, and how often swaps are accepted. This is a mechanism probe, not a preregistered confirmation. Also check a strict version of both orders. If tie removal specifically hurts the high-performing arms, it could help explain the blend penalty.

## 06 · Sideways moves, then a cleaner control

Fresh q=4 runs of fragments then gaps produced 36/256 perfect dialects. Rejecting ties gave 1/256. Mean edge preservation fell from 71.6% to 56.8%. Rejecting ties in the blend cut it from 58.5% to 55.4%. This supports a role for neutral drift. It cannot explain every aspect of the ordering effect.

There is a confound in my first comparison. Scoring a change against two radios at once is different from switching between them. To disentangle ordering and averaging, I will run another paired set (seeds 3001–3256, both sizes, greedy). Keep number of proposals and total weight on each radio fixed. Use the two original orders and blend, a balanced shuffle of individual proposals, strict alternation, or 24 alternating blocks starting with fragments. Primary follow-up contrast is shuffled vs blend on grammar transfer at 3q examples. Second contrast is fragments-first vs shuffled. Also measure nearest votes, edge preservation and perfect dictionaries. These are exploratory comparisons on fresh starts.

## 07 · There wasn’t a magic order

The shuffle was at least as interesting as the curriculum. In the larger world the grammar learner got 59.7% after shuffling vs 25.2% with the blend. Its gain was 34.5 points, paired 95% bootstrap interval 29.7 to 38.9. It beat the single fragments-to-gaps switch by 16.7 points (11.8 to 21.9). Strict alternation came in at 59.3%, just 0.4 points behind the shuffle with a difference interval spanning zero. The smaller world also showed the gain over blending (26.0 points), with no clear gap between shuffling and a single fragments-to-gaps switch.

My initial guess focused too much on the virtues of getting one pulse in isolation. What seems more useful in this search is deciding whether to keep a move before combining the feedback. This distinction also explains why averaging objectives may matter even when every channel has the same perfect solutions. The available evidence leaves room for both neutral drift and temporarily accepting losses under the joint objective.

My favorite moment is seed 3002. The blended pair had already made more progress by the first saved frame. It never got much further. At frame 14 the shuffled pair had put every trait into its own position. Seed 3004 is the antidote to a neat story. There the blended pair got a perfectly regular dialect and the shuffled pair never did. Both are in the interactive replay.

## 08 · The handoff

For the guided dive I took every fully regular dictionary from the 27-animal, greedy fragments-first arm of the original experiment. That gave 84 qualifying runs and 82 distinct dictionaries. The four examples in the notebook determine one grammar out of 1,296. I checked every level against that grammar, including each missing pulse and the replies the player has to compose. The blind test draws from 768 unfiltered runs in three original conditions. It scores the simulated grammar learner again on the player’s exact examples.

An automated browser exercised a mistake, a restart, a reload, all nine rounds, research controls, replay, pause, all 18 blind responses and the local JSON export. The script has access to the correct answers. That run tests the interface only. No human data were collected.

I reran the whole numerical pipeline and compared file checksums. All twelve numerical output files matched. Independent checks enumerated erasure masks, compared the fast listener to exhaustive grammar search, checked the swap rule against direct recomputation, verified the follow-up summaries and matched all the replay endpoints.

## 09 · What’s still open

Would the schedule effect survive if the listener had to learn a changing vocabulary from a few encounters, if meanings were correlated, or if the partners had to invent the first shared dictionary? Would a person prefer a different dialect than either of the simulated learners? These experiments leave all three questions open.
