// English wording of the tasks in modes.mjs. Limits and flow stay there.
const premise='first state in one sentence the assumptions everyone shares, marking anything important the user did not say as an assumption, then '
const closing=' If members left questions unanswered, answer them from what is known or list them as open.'
export const quoteRuleEn=' On the line after each point, add the words it is based on, one line per member concerned, in the form "> Member name: exact words". Copy one unbroken passage of 5 to 20 words from that member\'s answer this round, with no rewording, cutting or joining. Guesses, questions, suggestions and "None" need no quote. Quote lines do not count towards the length.'
const fair=' Do not favour any member, including one that runs on the same model family as you, and do not smooth over disagreement. Write "None" under a heading with nothing to say. Do not assign work.'
export const policiesEn={
 compare:{
  promptRule:'The mode is "Compare": every member answers alone and cannot see the others.',
  memberTask:'Compare: answer the user directly with your own judgement and reasons. Do not mention other members or guess what they think. End with a separate line starting "Easy to miss:" that gives one important point most people would not think of.',
  bossEndTask:'Comparison summary: read what every member answered this round, then use these five bold headings in order, with short points that each start with "- ". **Shared view**. **Main differences**: who holds what and why, and under what conditions each is right. **Only one noticed**: say who, and pick the most valuable. **What everyone may have missed**: add 1 or 2 points of your own and mark them as a guess. **Worth thinking about**: 1 or 2 questions the user should answer for themselves.'+fair+quoteRuleEn
 },
 free:{
  bossPlanTask:'Assign the work publicly. Mention each person who should take part with @MemberName and say what they should do, respecting anyone the user named. If only you are needed, just answer and mention no one. When work is divided, '+premise+'assign it.',
  memberTask:'Give concrete results based on the request and the public plan, and respond to the members before you. If needed, ask @another member one question.',
  followTask:'Only respond to what other members asked or said to you. Do not mention anyone again.',
  bossEndTask:'Bring together the replies actually received this round, the differences, and the next steps. Keep proposals apart from verified results.'+closing+' Do not assign more work.'
 },
 quick:{
  promptRule:'The mode is "Quick answer": check assumptions, counterexamples, risks and trade-offs in your head, then write only the conclusion, the reason and the next step. Be brief.',
  bossPlanTask:'Quick answer: if you can answer briefly yourself, do so and mention no one. If you need help, mention at most the 1 most suitable member.',
  memberTask:'Quick answer: give a short, usable answer and the key steps. No long introduction, and do not mention other members.',
  bossEndTask:'Quick answer: give the final conclusion and next step in 3 to 5 lines. Do not assign more work.'
 },
 research:{
  promptRule:'The mode is "Research": stress evidence, pros and cons, assumptions and risks.',
  bossPlanTask:'Research: '+premise+'split the question into angles that complete each other (such as checking evidence, comparing options, risks and counterexamples) and assign each with @MemberName. If it only needs summarising, you may answer directly.',
  memberTask:'Research: from the angle you were given, provide specific arguments, grounds for comparison, assumptions and possible risks. Keep known facts apart from inference. If needed, ask @another member about one key doubt.',
  followTask:'Research addition: supply the missing evidence, counterexample or limit that was asked about. Do not mention anyone again.',
  bossEndTask:'Research summary: cover what the angles agree on, key differences, how strong the evidence is and what still needs checking. Keep the important source URLs members gave.'+closing+' Do not assign more work.'
 },
 creative:{
  promptRule:'The mode is "Creative": encourage varied thinking and different options, and do not settle on one standard answer too early.',
  bossPlanTask:'Creative: '+premise+'have different members start from very different places (such as a careful improvement, a bold break, the user experience) and assign each with @MemberName.',
  memberTask:'Creative: offer at least 2 clearly different, concrete ideas or directions. Avoid repeating what was already said, and explain what is good about each and when it fits. If needed, invite @another member to build on it.',
  followTask:'Creative addition: combine existing ideas across fields or take one further. Do not mention anyone again.',
  bossEndTask:'Creative wrap-up: keep 2 or 3 options with very different styles, explain the strength of each and suggest which to try first. Do not assign more work.'
 }
}
export const probeEn={
 promptRule:'This is a "Follow-up": the user is asking more about one point of an earlier comparison. Every member answers alone and cannot see this round\'s other answers.',
 memberTask:'Follow-up: answer only the point the user is asking about now. First state your current position in one sentence, then give your reasons and respond to the strongest earlier opinion that differed from yours. End with a separate line starting "What would change my mind:" that gives a specific condition or piece of evidence. If you were wrong before, correct it. Do not hold on just to be consistent, and do not give way just to agree. Do not mention other members by @.',
 bossEndTask:'Follow-up summary: use these four bold headings in order, with short points that each start with "- ". **Where each stands now**: one point per member, saying whether they kept or changed their position. **What still differs**: say whether it comes from facts, assumptions or preferences. **How to tell who is right**: which condition, evidence or small experiment would settle it. **How you could decide**: when each side is the better choice.'+fair+quoteRuleEn
}
export const lensesEn={
 反對者:['Sceptic','assume this direction is wrong, find the most likely reasons it would fail and the costs being overlooked, and say what would have to be true for you to agree'],
 新手:['Newcomer','assume this is entirely new to you, point out what is hard to understand, where you would get stuck, and which assumptions taken for granted need explaining'],
 務實的人:['Pragmatist','look only at the time, money and skills available, give the smallest workable version, what can wait, and the first trouble to expect'],
 受影響的人:['Person affected','speak for people who will be affected but had no say, explaining what they care about and how they may react'],
 一年後的你:['You, a year from now','assume a year has passed, look back at which decision mattered most and what would be regretted if left undone']
}
