# 5. An assistant that only knows the site

**Decision.** The assistant answers from published content only. Fixed rules choose an expert and the facts it sees, one Gemini model writes the answer, and the visitor sends their own email.

**Why.** Recruiters skim, and a wrong answer about a person costs more than no answer. Choosing with rules takes no time and can be tested. Asking a second model to route or to check would double the wait.

**What it costs.** Families of words have to be kept by hand in `concepts.ts`. On Google’s free plan a busy day can use up the limit; then the fixed rules answer, more stiffly.

**Not done.** It doesn’t speak as Worof, promise a price or a date, or keep conversations.
