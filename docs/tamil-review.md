# Tamil text review for the demonstration lessons

**Sign-off for the written demo content, 29 November 2026.** Codex performed an AI-assisted bilingual editorial review of the eight seeded teacher statements, eight board descriptions, and six student question pairs. Each translation was read alongside its English statement and the saved board objects. The review covers the two fictional lessons bundled with the prototype. Human educator certification, live dictation accuracy, and the pronunciation of particular device voices are outside its scope.

## Teacher statements and boards

| Recorded segment | Reviewed Tamil meaning | Board evidence |
| --- | --- | --- |
| `linear-intro` | “x-இன் மூன்று மடங்குடன் ஏழைக் கூட்டினால் இருபத்திரண்டு கிடைக்கும்.” This describes three times x plus seven. | The starting equation is **3x + 7 = 22**. |
| `linear-move` | “இந்த எண்ணைச் சமன்பாட்டின் மறுபக்கத்திற்குக் கொண்டு செல்லுங்கள்.” The translation preserves the teacher’s reference to “this number.” | The highlighted object is **7** in the original equation at 00:06. |
| `linear-balance` | “இரு பக்கங்களிலிருந்தும் ஏழைக் கழிக்கிறோம்.” Subtracting seven from **both** sides preserves equality. | **3x = 22 − 7**, with the same **7** now on the right. |
| `linear-fifteen` | “இருபத்திரண்டிலிருந்து ஏழைக் கழித்தால் பதினைந்து கிடைக்கும்.” The operands and their order are correct. | **3x = 15**, with **15** highlighted. |
| `linear-divide` | “x-ஐத் தனியே பெற, சமன்பாட்டின் இரு பக்கங்களையும் மூன்றால் வகுக்கிறோம்.” The revised wording states that dividing both sides by three isolates x. | **x = 5**. The next board is empty, and its Tamil description states that the equation has been erased. |
| `geo-intro` | The translation assigns lengths மூன்று, நான்கு, ஐந்து to AB, BC, AC respectively. | In the drawn triangle A is above B, C is to its right, and AB and BC are perpendicular. |
| `geo-angle` | “B முனையில் உள்ள இந்தக் கோணம் தொண்ணூறு பாகை.” This places the 90-degree angle at the vertex shared by AB and BC. | The square angle marker is at **B**. The board description identifies the same angle. |
| `geo-opposite` | “இந்த AC பக்கமே கர்ணம்.” The following sentences locate AC opposite the right angle and give its length as ஐந்து அலகுகள். | The highlighted line runs from **A** to **C**, opposite **B**, and is labelled **5**. |

## Student questions

| English intent | Tamil question shown to the learner | Expected evidence |
| --- | --- | --- |
| Why did the teacher subtract seven? | ஆசிரியர் ஏன் ஏழைக் கழித்தார்? | Both sides are reduced by seven, at 00:14. |
| Which number was moved? | எந்த எண்ணை மறுபக்கத்திற்குக் கொண்டு சென்றார்? | The original **7**, at 00:06. The wording specifies a move across the equation. The earlier wording “எந்த எண் மாற்றப்பட்டது?” could also suggest that the number’s value changed. |
| What happened in the previous step? | முந்தைய படியில் என்ன நடந்தது? | From the erased board, the previous board contains **x = 5**. From the initial board, the interface explains in Tamil that there is no earlier saved board. |
| Show me the original equation. | அசல் சமன்பாட்டைக் காட்டு. | The first saved equation and its introductory explanation, at 00:01. |
| Where is the right angle? | செங்கோணம் எங்கே உள்ளது? | The marked angle at **B**, at 00:10. |
| Which side is the hypotenuse? | கர்ணம் எது? | Side **AC**, at 00:20. |

The timeline titles and spoken board descriptions follow the four equation states, the erased board, and the three triangle states. The selected triangle, angle and hypotenuse have Tamil visual and accessible labels in Tamil mode. The interface marks translated quotations **தமிழ் மொழிபெயர்ப்பு** and retains the recorded English source under **ஆசிரியரின் அசல் சொற்கள்**.

The paired retrieval test asserts that each question in the table returns the same segment, snapshot and object in both languages, the saved timestamp, and the requested quotation. It also checks the earlier wording of the moved-number question and the initial-board boundary. All 19 automated tests, TypeScript checks, and the production build passed after the edits. The four student browser checks passed against the rebuilt app, including the Tamil evidence and highlighted geometry labels. The speech control check used simulated speech callbacks. [Demo statements](../src/core/demos.ts) · [Student reader](../src/student/StudentWorkspace.tsx) · [Retrieval tests](../tests/core.test.ts) · [Browser checks](../tests/student-browser.mjs)
