# Snoraire V1: the complete overview

*What the app is, who it's for, why it exists, and everything it does, screen by screen.*

| | |
| --- | --- |
| **Product** | Snoraire, by Easmed. Powered by The Air Station. |
| **This version** | V1, the pilot release: a focused version of the full app (V2) |
| **Markets** | Singapore and Malaysia |
| **Platforms** | iOS and Android phones |
| **Status** | Clickable prototype, version 0.1.0. Not yet a working recorder (see [What's real today](#14-whats-real-today-and-whats-not)). |
| **Try it** | [Live prototype](https://aud-nco.github.io/easmed/the-air-station/airese/prototype/) · [Design system](https://aud-nco.github.io/easmed/the-air-station/airese/design-system/) |
| **Written** | 3 November 2026, from the current code and product docs |

**How to read this.** Parts 1 to 4 tell the story and take five minutes. Parts 5 to 11 are the full product detail. Parts 12 to 16 cover the design rules, what's real, what's undecided and where to go next.

---

## 1. The short version

Most people who snore think that's all it is. They've never heard themselves, and they have no reason to see a doctor about something a partner jokes about. Some of them stop breathing, again and again, every night, and never know.

**Snoraire shows people what happened while they slept and helps them decide what to do next.**

You put your phone by the bed, tap once, and go to sleep. In the morning you tap once more and see your night: a Snore Score, how often your breathing paused, a plain sentence saying what that means, and short recordings of the moments that matter. If it's worth doing something about, one button connects you to a sleep care team.

There's no watch, ring or mat to buy, and no clinic to visit before you know whether you need one.

---

## 2. The problem

**Sleep apnoea goes unnoticed.** Easmed's brand brief cites a figure of up to 80% of cases going undiagnosed. *(Check this figure and its source before using it publicly.)*

Four things keep people from finding out:

- **It happens while you're asleep.** You can't observe your own breathing at 3 am.
- **"It's just snoring."** Snoring is common and often treated as a joke, so it doesn't feel medical.
- **The first step feels big.** A clinic, a test or an insurance question is a lot to take on for something you aren't sure about. Particularly in Singapore and Malaysia, people may want to understand what's happening before they enter the healthcare system.
- **Existing tools stop short or cost extra.** Some need a device you have to buy. Others record the night but leave you to work out what it means.

---

## 3. Who it's for

| Person | Their situation | What they need from Snoraire |
| --- | --- | --- |
| **The snorer** (primary user) | Often prompted by a partner. Usually not technical. Reads the results groggy, at about 6:30 am. | One clear answer, in plain words, with something they can hear. |
| **The partner** | Hears the snoring, worries, and often pushes for action. | Something more convincing than "you snore." |
| **The curious user** | Wants the detail behind the headline. | More measures, one level down, never on the main page. |
| **The doctor** | May be shown a report. | Clear measures, and how they were obtained. |
| **The sleep care team** (The Air Station) | Receives callback requests. | People who are ready to talk, along with their night's data. |

---

## 4. The goal, and why the app works the way it does

### The objective

**Move people from "It's just snoring" to "I should get this checked."**

For Easmed, a user becomes a **lead** when they ask to talk to The Air Station's sleep care team or share a report with a doctor. For the user, the win is simpler: knowing whether it's worth doing anything at all.

### The journey Snoraire is designed around

**Dismissal → Curiosity → Evidence → Understanding → Concern → Action**

Each step needs its own message. Jumping straight from dismissal to fear makes people delete the app.

The turning point is hearing yourself. Snorers say "I didn't know that I snored at all" before a recording, and "…and actually heard myself" after one. That's why recordings sit at the centre of the product.

Ownership of the journey is split: **marketing earns the first night, the product earns belief, and care earns action.**

### Why choose Snoraire

| Promise | What it means for you |
| --- | --- |
| **Private by default** | Start at home, before any clinic, test or insurance question. |
| **Nothing extra to buy** | Your phone does the work. No watch, ring, mat or other hardware. |
| **Evidence you can hear** | The night becomes short moments you can play back, not just a number. |
| **A clearer next step** | You know when to keep watching and when to talk to someone. |

### How it differs from the alternatives

This is Easmed's own positioning, drawn from its competitor research.

| Alternative | The gap Snoraire fills |
| --- | --- |
| Apple, Samsung, Withings | They need a watch or a mat. Snoraire needs only a phone. |
| SnoreLab, Sleep Cycle | They stop at the recording. Snoraire points to a next step, with a care team behind it. |
| Doing nothing | You'd never know. Snoraire takes one tap at bedtime and one in the morning. |

### Product principles

- **Recordings are the proof.** Every result leads to something you can hear.
- **Evidence, not alarm.** The data can look striking. The words stay calm.
- **One headline first, detail on tap.** Glance, then explore, then the full report.
- **Compare with yourself.** "Usual" means your own recent nights, never other people.
- **Private by default.** Sound is analysed on the phone.
- **Claim only what's validated.** No number appears unless Engineering and Clinical stand behind it.
- **Don't diagnose.** Snoraire says what it heard, not what it means medically.

---

## 5. How the app fits together

```text
FIRST RUN
Splash → Walkthrough (3 pages) → Create account → Microphone → Notifications
       → Your details → About you → Home

RETURNING
Splash → Home (logged in), or Log in (logged out)

EVERY NIGHT
Home → tap record → Recording (lock the phone, sleep)
     → tap stop → "Looking through your night" → the night's report

TABS:  Home  |  Reports

Home    → Record → Recording → Bedtime check-in
        → Avatar → Profile → Your details · Our centres · Change password
Reports → Last night's report → Night report · Remedies · Care request
        → Calendar → any other night's report
```

**Navigation rules**

- A floating tab bar switches between **Home** and **Reports**.
- Back buttons name where they go ("‹ Home", "‹ Recording").
- Sheets hold explanations, confirmations and extra detail. They close with a tap outside, a drag, or Android's back button.
- Recording is a full-screen takeover with no swipe-back, so a half-asleep gesture can't end the night.

---

## 6. Getting started

### Splash

The Snoraire logo on the night gradient. No loading text and no tagline. It then moves to Home, Log in, the rest of set-up, or the walkthrough, depending on where you left off.

### Walkthrough

Three pages. Swipe or tap the dashes to move. Each has a headline, and an (i) with a little more.

| # | Headline | The (i) adds |
| --- | --- | --- |
| 1 | Record your sleep with just your phone. | Put your phone by the bed and tap record. Snoraire listens for snoring and breathing, and keeps short moments you can play back in the morning. |
| 2 | Private. Recordings stay on your phone. | Snoraire works out your night on your phone. Your recordings stay there. |
| 3 | Know when it's worth getting checked. | One night is hard to read on its own. Snoraire only suggests talking to a doctor when the same thing shows up night after night. |

**Get started** goes to Create account. **I already have an account**, pinned to the bottom of every page, goes to Log in.

### Create account

Email, password and agreement to the Terms.

1. Tapping **Verify** inside the email field sends a 6-digit code and opens a sheet.
2. You copy the code from the email and tap **Paste code** in that sheet. The field then shows Verified.
3. **Continue** stays dimmed until the email is verified. Tapping it anyway explains why.

Changing the email undoes the verification.

### Log in, and forgotten passwords

**Log in** takes an email and password, then goes straight Home. **Forgot password?** sends a code using the same sheet as sign-up, then asks for a new password.

### Permissions

Two screens, each explaining why before asking. They're never a dead end.

| Permission | Screen says | If you skip or decline |
| --- | --- | --- |
| **Microphone** | "Let Snoraire listen while you sleep." Snoraire listens all night for snoring and breathing. Your recordings stay on your phone. | A second-chance sheet says why it matters or, once you've refused, how to enable it in Settings. Home keeps a banner showing until it's on. |
| **Notifications** | "Turn on notifications." A reminder at bedtime, so you don't miss a night. | Same pattern. Profile also offers **Turn on**. |

### Your details

Name and phone number, both required. An (i) explains the phone number is there so the sleep care team can call you when you ask them to. Singapore and Malaysia are pinned first in the country list.

### About you

Five questions, all required, shown as a list. Each row opens a small sheet built for that one question. An (i) explains: "This helps us understand your nights, and helps a doctor read your report if you share it."

| Question | How you answer |
| --- | --- |
| **Gender** | Male, Female or Transgender, or a quieter "Prefer not to say", which counts as an answer. |
| **Date of birth** | Day, month and year wheels showing your age as they turn. Snoraire is for ages 13 and up. |
| **Height** | A ruler you drag, in cm or ft/in. |
| **Weight** | A ruler you drag, in kg or lb. Together with height, this gives your BMI. |
| **Where you live** | **Singapore:** one tap. **Malaysia:** pick from ten popular places (Kuala Lumpur, Petaling Jaya, Shah Alam, Subang Jaya, Klang, Johor Bahru, Penang, Ipoh, Kota Kinabalu, Kuching), or enter a 5-digit postcode if you live somewhere else. This lets the sleep care team suggest a centre near you. |

**Begin your journey** finishes set-up and goes Home. All of it can be edited later in Profile.

---

## 7. Every night

### Home

The bedtime screen, with one job: start a recording.

**A record button** sits at the centre, with "Tap to start recording" and a quiet line beneath: "Private. Recordings stay on this phone." There's no stop time to set. If recording can't start, a problem screen appears instead (part 10).

**Before you sleep** opens when you tap the record button: space for a photo (Marketing and Engineering to supply) and three tips (put your phone by your bed, plug it in, keep the room quiet), then **Start recording**. It shows every time until **Don't show again** is ticked. Tapping outside closes it without recording.

**A banner** above it shows the single most useful message, in this order:

| Priority | When | Message | Action |
| --- | --- | --- | --- |
| 1 | Microphone is off | Snoraire needs your microphone to record your night. | Turn on microphone |
| 2 | Last night stopped early | Last night's recording stopped at 2:14 am. Everything up to then is saved. | See what was saved |
| 3 | Notifications are off | Turn on notifications for a bedtime reminder. | Turn on notifications |
| 4 | Otherwise | Keep your phone on charge, or above 70%, while you record. | None |

The avatar opens Profile.

### Recording

Shown all night. The rule is **start with a tap at bedtime, stop with a tap when you wake.**

- **On screen:** "Recording…", "Listening privately, on this phone", a ring that moves with the sound, and "Tap to stop recording".
- **Tips:** short lines such as "Keep Snoraire open. Just lock your phone."
- **Bedtime check-in:** a banner to add tonight's check-in.
- **Stopping:** tap, then confirm. A stray tap costs nothing.
- **Safety net:** recording stops by itself after 8 hours, to protect battery and storage. The screen says so.

**Decisions behind this, and why:**

| Decision | Why |
| --- | --- |
| No stop time at bedtime | Nobody knows when they'll wake. A time set too early loses data, and the end of the night often matters most. Stopping late costs nothing. |
| No scheduled start | iOS and Android 14+ don't let an app switch on the microphone from the background. A start time the phone silently ignores is worse than none. |
| No alarm | Snoraire doesn't wake anyone. A badly built alarm would be the worst failure the app could have. |
| The morning stop is the way in | Waking, tapping stop and seeing your night straight away is the moment the product is built around. |

### Sleep diary: the Bedtime check-in

Over time, this links what you did to how the night went. Remedies moved here from the morning report in December 2026, so there's one check-in.

| Check-in | When | Where from | What you tap |
| --- | --- | --- | --- |
| **Bedtime check-in** ("Anything that may affect tonight.") | Before sleeping | The Recording screen | Alcohol, Caffeine, Ate late, Worked out, Smoking, Sedative, Blocked nose, Sick, Exhaustion |
| | | | Any of the 16 remedies below, under "Using a remedy tonight?" |

**Same as last night** fills in the previous choices in one tap.

| Remedy group | Options |
| --- | --- |
| **Sleep position** | Side sleeping, Wedge pillow, Positional therapy, Anti snore pillow |
| **Nose** | Nasal strip, Nasal dilator, Nasal spray, Neti pot, Allergy relief |
| **Mouth and throat** | Mouthpiece, Tongue retainer, Mouth tape, Throat spray, Chin strap |
| **Room** | Air purifier, Humidifier |

---

## 8. Every morning: the report

This is the most important screen in the app. It's the Reports tab, and it opens on your most recent night, so stopping a recording leads straight here.

### While it's being prepared

"Looking through your night", with one line at a time: finding snoring and breathing pauses, picking the moments worth hearing, comparing with your usual nights, putting your report together. A sheet also asks "How was your night?". You can pick an answer or dismiss it.

### Three kinds of night

Every readable night is one of three, using **the higher of** its two bands. Nothing is added up, so two moderates are still moderate.

| | Snore Score | Breathing pauses | Verdict card | Next step |
| --- | --- | --- | --- | --- |
| **Ordinary** | 0–35, Low | Under 5 an hour, Rarely | Blue | **Record tonight** (blue) |
| **Moderate** | 36–70, Moderate | 5–14.9 an hour, Sometimes | Warm dusk | **Talk to our sleep care team** (amber), with a round **Use a remedy** button |
| **Severe** | 71–100, High | 15 or more an hour, Often | Wine | **Talk to our sleep care team** (coral) |

*These bands are provisional, to be confirmed by Engineering and Clinical and tuned with real data.*

### The page, top to bottom

1. **Header.** The date, the length of the recording and when it ran, a "Last night" tag, and a calendar button.
2. **Two score tiles.**
   - **Snore Score:** a ring with a number from 0 to 100 and a level word.
   - **Breathing pauses:** a ring with an icon and a plain word (Rarely, Sometimes, Often), deliberately without a number. A small star opens "What's a breathing pause?".
   - Each has a **Listen** button, which scrolls down to that moment in the recording, picks it and briefly lights up the card. It doesn't start playing until you press play.
3. **The verdict card.** A headline, one short line, and the one next step, over the night's colours, with that night's snoring drawn as a graph behind the words. There are 15 written verdicts, five per kind of night, which take turns from night to night. Examples:
   - *Ordinary:* "Easy breathing. Only a few breathing pauses."
   - *Moderate:* "A noisier night. Your snoring was loud at times."
   - *Severe:* "Breathing paused a lot. This is worth getting checked."
4. **Bedtime check-in.** One row with how much was logged; tap for a sheet with each as an icon and its name. Nothing logged: no row.
5. **Your night in sound.** A chart of the whole night. Tap a moment to hear it.
6. **The moment player.** Up to three key moments: the two loudest snoring episodes and a breathing pause. It opens on the pause, as that's the clearest proof. You can step between them.
7. **Snoring and Sleep tiles.** Time with a comparison to your usual and small hourly bars; and sleep time with a level and a strip showing restless gaps.
8. **Night report card.** Opens the full detail.
9. **Privacy footer.**

A **sticky footer** appears once the verdict card has scrolled away. It repeats the same button, so the page never offers two different actions.

### Three levels of detail

| Level | For | What |
| --- | --- | --- |
| **Glance** | Everyone, at 6 am | The two scores, the verdict and its one next step |
| **Explore** | Engaged users | The night in sound, the moments, snoring and sleep |
| **Report** | The curious, and doctors | The Night report sheet |

### The Night report

A full-height sheet, "handy to show a doctor". V1 deliberately limits it to the snoring measures Snoraire can stand behind, following a stakeholder review in October 2026:

- Time recorded, snoring time, snoring per hour, and snoring rate
- How loud, as a share of snoring time: light, moderate, loud and very loud
- How Snoraire measures: the phone's microphone checks the sound at regular intervals, on the phone itself

It leaves out decibel figures, pause counts, coughs, movement and scores for now, and says that it isn't a diagnosis.

### Taking action

**Talk to our sleep care team** opens a sheet from the report:

1. "Thank you for showing your interest to connect with Snoraire sleep care team." Once you proceed, your night's data will be shared with the team. **Request a call back** · **Not now**.
2. The sheet changes to a tick and "Request noted. Someone from our team will get in touch with you soon."

**Use a remedy** (moderate nights) opens **Remedies to try**: every remedy, each with one plain line on what it does, such as "Sticks across your nose and gently opens the nostrils." It isn't medical advice and names no products.

**Record tonight** (ordinary nights) goes Home, to the record button. Under it: "Record a few nights to see a pattern."

### Looking back

The **calendar** drops down from the top of Reports.

- Each recorded night shows a ring for its Snore Score. A dashed ring means Snoraire recorded but couldn't hear clearly. No ring means nothing was recorded.
- Pick any recorded night to see its report. Move by month or jump through a month grid.
- If you've missed several recent nights, a calm note suggests a bedtime reminder.

Before your first recording, Reports shows an empty state with no button. Recording starts from Home.

---

## 9. Profile

Opened from the avatar on Home.

| Section | What's there |
| --- | --- |
| **You** | Name and contact details → **Your details**, using the same fields as set-up, with a Save button. |
| **Sleep care** | **Talk to our sleep care team** · **Our centres**, listing each centre's area, address and hours with **Call** and **Directions**. |
| **Settings** | **Bedtime reminder** (a switch, "Every night at 10 pm") · **Microphone** (a switch) |
| **Help improve Snoraire** | **Share usage analytics** (a switch, on by default; also on set-up's last step). Never recordings or scores. |
| **About** | How Snoraire works · Privacy policy · Terms of use |
| **Account** | **Change password** · **Log out** (asks first; recordings stay) |
| **Your data** | **Delete all recordings** |

**Delete all recordings** asks first, then removes only the audio. Your check-ins, reports and insights stay, without Listen or the player: "The audio was deleted. The chart and scores stay."

There's no delete account in V1 at present, which is an open question (part 15).

---

## 10. When something goes wrong

Every problem uses one template: **image, problem, reason, how to fix it, one button.** Few words, and no blame.

| Case | Where | Problem | Fix | Button |
| --- | --- | --- | --- | --- |
| Not enough space | On tapping record | Not enough space to record | Clear files you don't need. | Try again |
| Couldn't start | On tapping record | Oops! Couldn't start recording | Close the app and try again. | Try again |
| Couldn't hear clearly | That night's report | Couldn't hear clearly | Put your phone closer to the bed. | Record tonight |
| Stopped in the night | That night's report | Recording stopped at 2:14 am | Keep it charging, with Do Not Disturb on. | See what was saved |
| Paused | Back in Snoraire that night | Recording paused | Keep Snoraire open. Just lock your phone. | Carry on recording |

**Partial nights.** With under 2 hours saved you get clips only. With 2 hours or more you get scores too, labelled "Partial recording". A partial night is never compared with your usual.

**App update.** A forced full-screen prompt with no Skip: "Update Snoraire to keep recording." Recordings and reports stay on the phone.

---

## 11. How Snoraire measures things

*All formulas and ranges here are placeholders until Engineering and Clinical confirm them.*

| Measure | Meaning | Levels |
| --- | --- | --- |
| **Snore Score** | 0 to 100, lower is quieter. Half comes from how loud the snoring was, half from how much of the night it took up. | Low 0–35 · Moderate 36–70 · High 71–100 |
| **Breathing pauses** | Pauses per hour of sleep. Shown only as a word. | Rarely under 5 · Sometimes 5–14.9 · Often 15+ |
| **Snoring time** | Total time Snoraire heard snoring, and its share of the recording. | |
| **Usual** | The average of your own recent nights. Never other people. | |
| **Trend** | Compared with your usual. | More than usual · About usual · Less than usual |

**Why pauses appear as a word.** The bands at 5 and 15 match clinical cut-offs for sleep apnoea, so an exact hourly number would read as a diagnosis. Clinical and Regulatory must agree before one is shown.

**Why V1 shows no decibels.** Phone microphones are uncalibrated and vary, so the numbers wouldn't be comparable or dependable.

### How Snoraire gets more direct over time

The **escalation ladder** is the intended behaviour as the evidence builds:

| Step | Example |
| --- | --- |
| 1. Notice | You snored for 42 minutes. |
| 2. Compare | That's more than your usual. |
| 3. Spot a pattern | 4 of the last 7 nights. |
| 4. Explain | Loud, frequent snoring can come with paused breathing. |
| 5. Suggest | Worth mentioning to a doctor. |
| 6. Help them act | Talk to a sleep care team. |

V1's verdict is based on one night at a time, so it doesn't yet climb this ladder across nights (see part 15).

---

## 12. How it looks and speaks

### Voice

| Principle | ✗ Avoid | ✓ Use |
| --- | --- | --- |
| **Plain** | 17 respiratory events detected. | Your breathing was interrupted 17 times last night. |
| **Factual** | You may have sleep apnoea. | Your breathing paused often last night. |
| **Calm** | Poor sleep detected. | Last night was more broken than usual. |
| **Useful** | Consult a doctor immediately. | Hear what happened at 2:14 am. |

**There are two ways to get it wrong.** Too scary: "Warning: signs of sleep apnoea detected." People panic or leave. Too soft: "Interesting night! Tap to take a look." People never act.

**Off limits:** diagnosing, blaming weight, age or drinking, inventing urgency, comparing you with "normal people", badges or streaks, and claiming more than the technology can detect.

### Visual language

**"Night, with one warm light."** It's a dark interface built to be read in a dark bedroom at 6 am. It should feel calm, clear, private, trustworthy and modern: **medical, not clinical**. It shouldn't feel like hospital software, a meditation app, a fitness dashboard or a novelty snore app.

| Element | Rule |
| --- | --- |
| **Base colours** | Midnight background, Deep cards, Moon text, Mist muted text |
| **Button colours** | Breath blue `#A1B5F5`, Lamp amber `#EDB972`, and one coral `#F4877B` for the care action on a severe night. These were softened by 15% in November 2026, keeping their lightness and contrast. |
| **Data colours** | One per kind of data: Ember for snoring, Iris for breathing, Dew for sleep. Loudness runs from cyan to red in charts, and only truly loud snoring reaches red. |
| **Type** | Montserrat for titles and buttons, Inter for reading text |
| **Icons** | Material Symbols, Outlined |
| **Motion** | Two presets, slow and fast. Nothing snaps, bounces or overshoots. |
| **Images** | Real people in dim, blue-toned rooms. Glowing line art for prompts. |

### Accessibility

The target is **WCAG 2.2 AAA**:

- 7:1 contrast for text, and 44 pt touch targets
- Nothing smaller than 12 pt
- Reduce Motion always respected
- Colour is never the only cue; words and shapes carry the meaning too
- Every gesture has a tap alternative
- Headlines, labels and states are set up for screen readers
- Plain language throughout

---

## 13. Privacy

- **Analysis:** sound is analysed on the phone.
- **Storage:** recordings stay on the phone. Snoraire keeps short moments rather than a whole night's audio. *(Engineering to confirm.)*
- **Sharing:** nothing is meant to leave the phone unless you choose to share it. Requesting a call back shares that night's data with the sleep care team, and the sheet says so first.
- **Control:** you can delete all your audio at any time.
- **Wording:** privacy is said in one short line, and never claims more than the system actually does.

---

## 14. What's real today, and what's not

**V1 is a prototype.** It shows how the product should look, feel and flow, but all results come from generated sample data.

| Built in the prototype | Still to build |
| --- | --- |
| Every screen, state and flow in this document | Real audio capture and on-device analysis |
| Sample nights that always look the same | Validated snoring and pause detection |
| Navigation, sheets, forms and animations | Real accounts, email codes and on-device storage |
| The design system and its documentation | Sending callback requests to the care team (CRM) |
| | Scheduling the bedtime reminder |
| | Real detection of recording problems |
| | Version check for the update prompt |
| | Sharing or exporting a report for a doctor |
| | Partner sharing of a clip |
| | Comparing remedies across nights ("did mouth tape help?") |

**Prototype behaviour to be aware of:** forms accept any input, and support details, centre addresses, and the Terms are placeholders. The Privacy Policy is the approved text of 17 November 2026.

**Technology:** Expo SDK 57, React Native, TypeScript and expo-router, sharing one design system with V2. The prototype is published to the site on every push to `main`.

---

## 15. What's still undecided

The full list of 38 items is in [OPEN-ITEMS.md](OPEN-ITEMS.md). These matter most.

### Questions that affect the product's promises

| Question | Why it matters |
| --- | --- |
| **"Recordings stay on your phone" vs the callback** | Several screens promise this, yet a call back shares data with the team. The wording needs to allow for it. |
| **"Only suggests a doctor night after night" vs one-night verdicts** | The walkthrough says Snoraire waits for a repeated pattern. Today, one moderate or severe night already offers "Talk to our sleep care team". Either the promise or the logic should change. |
| **"Most sleep apps don't" do this** | The breathing-pause sheet makes this competitive claim, and it needs sign-off. |
| **Medical-device position** | The regulatory status and disclaimer wording are still open. |

### Clinical and engineering

- How accurate is pause detection, in both false and missed pauses?
- Can a per-hour breathing figure be shown at all, and with which bands?
- The Snore Score formula and all guide ranges.
- Is it true that only snoring is recorded? Does Snoraire keep clips only, or the whole night's audio?
- Does the Sleep card show sleep, or only time recorded? This was flagged in review and hasn't been resolved.
- Do the 8-hour cap, 200 MB space need and 2-hour minimum hold up against real measurements?

### Product and design

- **What should be loudest on the report: breathing pauses or the call to action?** Stakeholders differ. The layout options made to compare this were removed in December 2026.
- Verdict copy by cause. A severe night can come from snoring alone, but today's Severe copy assumes breathing pauses.
- Keep "Use a remedy", or remove it as implying an unbuilt feature?
- Callback has three entry points, and only the report's explains data sharing.
- Delete account: it's removed from V1 but being built for PDPA. Is it in the beta?
- Bedtime reminder time and notification copy.

---

## 16. Measuring success, and where to go next

### How we'll know it's working

| Goal | Signal |
| --- | --- |
| **Retention** | People record more than one night, and reach three, enough for a first comparison. |
| **Proof** | The share of morning sessions that play at least one clip. |
| **Action** | More people go from a flagged night or pattern to talking to the sleep care team or sharing a report. |
| **Trust** | Fewer people turn off notifications or delete their data. |
| **First A/B test** | Two versions of the "worth getting checked" message. |

### Further reading

| Document | Covers |
| --- | --- |
| [PRD.md](PRD.md) | Detailed requirements. Parts are older than the current build (see below). |
| [OPEN-ITEMS.md](OPEN-ITEMS.md) | Every open decision, with suggested owners |
| [RECORDING.md](RECORDING.md) | The recording rules and their reasons |
| [BRAND.md](../../design-system/docs/BRAND.md) | Voice, tone, colour, type and accessibility |
| [Design system README](../../design-system/README.md) | Tokens and components |

**Where this document and the PRD differ, this one follows the current build.** The PRD still mentions Night Notes (now the Bedtime check-in), having no accounts, optional About you details, Erase everything, and some report sheets, a recent-nights card and decibel figures that aren't in V1 today.

### Glossary

| Term | Meaning |
| --- | --- |
| **Breathing pause** | A moment when breathing stopped for 10 seconds or more, then started again, often with a gasp or snort. Counted, not diagnosed. |
| **Snore Score** | A 0 to 100 summary of how loud and how much you snored. Lower is quieter. |
| **Verdict card** | The card that says, in plain words, what kind of night it was and what to do next. |
| **Moment / clip** | A short recording worth hearing. |
| **Usual** | Your own recent average, never other people's. |
| **Night report** | The sheet with the detailed snoring measures and how they're measured. |
| **Bedtime check-in** | The quick tap-to-choose diary entry before each night: what happened today, and any remedies. |
| **Sleep care team** | The Air Station's team, who can go through your nights and suggest a next step. |
| **The Air Station** | Easmed's sleep care service. |
| **Lead** | A user who asks to talk to the care team or shares a report with a doctor. |
| **V1 / V2** | V1 is the pilot, with less functionality and some UX changes. V2 is the full app. |
