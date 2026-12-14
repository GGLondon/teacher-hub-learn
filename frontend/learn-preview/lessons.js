export const learners = [
  { name: 'Alex', tutor: 'Jaz', subject: 'Maths' },
  { name: 'Mia', tutor: 'Aya', subject: 'English' },
  { name: 'Sam', tutor: 'Aya', subject: 'Maths' },
  { name: 'Ellis', tutor: 'Jaz', subject: 'English' },
  { name: 'Noor', tutor: 'Jaz', subject: 'Maths' }
];

// All learners, learning records and activities in the local prototype are fictional.
export const unitTitles = { Maths: 'Working with percentages', English: 'Reading for meaning' };
export const courses = {
  Maths: [
    { title: 'Percentage discounts', intro: 'You found 25% of a price last time. Let’s use that to work out what you’ll actually pay.',
      question: 'A £40 jacket has 25% off. What is the sale price?', answers: ['£10', '£30', '£35'], correct: 1,
      hint: 'A quarter of £40 is £10. Take that discount away from the original price.', explanation: 'The discount is £10, so the sale price is £40 − £10 = £30.', skill: 'Found a sale price using a percentage discount' },
    { title: 'Percentage increases', intro: 'Practise adding a percentage increase to a starting price.',
      question: 'A £50 ticket goes up by 10%. What is the new price?', type: 'money', correctValue: 55,
      hint: 'Find one tenth of £50, then add it to the original price.', explanation: '10% of £50 is £5. The new price is £55.', skill: 'Calculated a percentage increase' },
    { title: 'Comparing offers', intro: 'Use your percentage skills to compare two sale prices.',
      question: 'Two £80 coats are on sale. Which offer saves more?', answers: ['20% off', '£18 off', 'Both save the same'], correct: 1,
      hint: '10% of £80 is £8. Double it to find 20%.', explanation: '20% saves £16. The £18 discount saves £2 more.', skill: 'Compared two discount offers' }
  ],
  English: [
    { title: 'Choosing a quotation', intro: 'Choose a detail from a passage that supports your interpretation.',
      question: '“Leah gripped the handle, counted to three, then pushed.” Which phrase most clearly suggests hesitation?', answers: ['“the handle”', '“counted to three”', '“then pushed”'], correct: 1,
      hint: 'Look for the pause before Leah acts.', explanation: 'Counting to three delays the action and suggests Leah is gathering her courage.', skill: 'Selected a quotation to support an interpretation' },
    { title: 'Explaining word choice', intro: 'Explore how a single verb shapes a reader’s impression.',
      question: '“The gate groaned.” What does the word “groaned” make you imagine? Explain your idea in a sentence.', type: 'written',
      hint: 'Think about the sound someone makes when lifting something heavy.', explanation: '“Groaned” gives the gate a strained, almost human sound.', skill: 'Explained the effect of a verb' },
    { title: 'Reading for contrast', intro: 'Compare two details and think about the effect on the reader.',
      question: '“Outside, people cheered. Inside, the clock ticked.” Which contrast stands out?', answers: ['Day and night', 'Heat and cold', 'Celebration and quiet'], correct: 2,
      hint: 'Compare the sounds in the two places.', explanation: 'The cheers outside make the quiet ticking inside feel more pronounced.', skill: 'Identified a contrast in a passage' }
  ]
};
