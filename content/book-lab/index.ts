import conversations from './conversations.json' with { type: 'json' }
import friends from './friends.json' with { type: 'json' }
import type { Subject, Course, SpeakingDrill } from '../../src/content/types'

type Exercise = {
  slug: string
  title: string
  hindiTitle: string
  seconds: number
  en: SpeakingDrill['en'] & { idea: string }
  hi: SpeakingDrill['hi'] & { idea: string }
}

const extra: Record<string, Exercise> = {
  friends: {
    slug: 'repair-credit',
    title: 'Give credit and correct a mistake',
    hindiTitle: 'श्रेय दें और गलती सुधारें',
    seconds: 45,
    en: {
      idea: 'Carnegie encourages specific, sincere appreciation.',
      prompt:
        'A colleague restored the billing service. In the handover they wrote that all 14 stores are online. Two stores still need to confirm. Correct the record privately before the manager sees it.',
      outline: 'Specific thanks → Evidence → Joint correction',
      model:
        'Thanks for getting billing back before the morning rush. I have confirmations from twelve stores. Two still haven’t replied. Could we change the note to “twelve confirmed, two pending”? I’ll call those two and update you by ten.',
      phrase: 'Could we change the note to…?',
      checks: [
        'I named the work I appreciated.',
        'I separated unconfirmed stores from failed stores.',
        'I offered a correction and took responsibility for the calls.',
      ],
      retry: 'Your colleague says “I checked them myself.” Ask what they verified before proposing the wording.',
    },
    hi: {
      idea: 'कार्नेगी सच्ची तारीफ़ में यह साफ़ बताने पर ज़ोर देते हैं कि कौन सा काम अच्छा लगा।',
      prompt:
        'आपके साथी ने बिलिंग चालू कर दी। हैंडओवर में लिखा है कि सभी 14 स्टोर ऑनलाइन हैं। दो ने अभी पुष्टि नहीं की। मैनेजर को भेजने से पहले साथी से अलग बात करें।',
      outline: 'काम की तारीफ़ → तथ्य → मिलकर सुधार',
      model:
        'सुबह की भीड़ से पहले बिलिंग चालू कर दी, शुक्रिया। मेरे पास बारह स्टोर की पुष्टि है। दो का जवाब अभी बाकी है। क्या हम लिखें कि बारह ने पुष्टि की है और दो के जवाब का इंतज़ार है? मैं दोनों को फ़ोन करके दस बजे तक बता दूँगा।',
      phrase: 'क्या हम इसे ऐसे लिख सकते हैं…?',
      checks: [
        'मैंने बताया कि किस काम के लिए शुक्रिया कह रहा हूँ।',
        'मैंने जवाब न आने को खराबी नहीं कहा।',
        'मैंने सही शब्द सुझाए और फ़ोन करने की ज़िम्मेदारी ली।',
      ],
      retry: 'साथी कहता है, “मैंने खुद जाँच लिया था।” अब पहले पूछें कि उन्होंने क्या जाँचा।',
    },
  },
  'human-nature': {
    slug: 'revise-view',
    title: 'Change your view when evidence changes',
    hindiTitle: 'नई जानकारी पर अपनी राय बदलें',
    seconds: 45,
    en: {
      idea: 'Greene describes how an initial belief can colour the evidence we notice.',
      prompt:
        'You blamed a slow rollout on a technician in a team call. The change log now shows a required approval arrived 40 minutes late. Correct yourself in the same group and identify the next check.',
      outline: 'Own the claim → New evidence → Open question',
      model:
        'I said earlier that the technician held up the rollout. That was premature. The approval arrived forty minutes after the planned start. We still need to check when the installation actually began. I’ll compare the timestamps before we assign a cause.',
      phrase: 'I need to correct something I said earlier.',
      checks: [
        'I owned my earlier statement.',
        'I cited a verifiable time.',
        'I avoided assigning blame to a second person.',
      ],
      retry: 'Someone asks “So it’s the approver’s fault?” Answer in two sentences and name the missing evidence.',
    },
    hi: {
      idea: 'ग्रीन बताते हैं कि पहली धारणा हमारे ध्यान को चुनिंदा तथ्यों तक सीमित कर सकती है।',
      prompt:
        'टीम कॉल में आपने देरी के लिए टेक्नीशियन को ज़िम्मेदार कहा था। अब लॉग में दिखा कि ज़रूरी मंज़ूरी 40 मिनट देर से आई। उसी टीम में अपनी बात सुधारें।',
      outline: 'अपनी बात मानें → नया तथ्य → बाकी जाँच',
      model:
        'मैंने पहले कहा था कि टेक्नीशियन की वजह से देरी हुई। मैंने जल्दबाज़ी में ऐसा कहा। लॉग के मुताबिक मंज़ूरी तय समय से चालीस मिनट बाद मिली। इंस्टॉलेशन कब शुरू हुआ, यह जाँचना बाकी है। वजह बताने से पहले मैं दोनों समय मिलाकर देखूँगा।',
      phrase: 'मुझे अपनी पिछली बात सुधारनी है।',
      checks: ['मैंने अपनी पिछली बात की ज़िम्मेदारी ली।', 'मैंने लॉग का समय बताया।', 'मैंने अब किसी दूसरे पर दोष नहीं डाला।'],
      retry: 'कोई पूछता है, “तो गलती मंज़ूरी देने वाले की है?” दो वाक्यों में बताइए कि कौन सी जाँच बाकी है।',
    },
  },
  'sell-or-be-sold': {
    slug: 'compare-costs',
    title: 'Compare two offers honestly',
    hindiTitle: 'दो विकल्पों की लागत साफ़ बताएँ',
    seconds: 45,
    en: {
      idea: 'Cardone emphasises being able to explain the value of an offer.',
      prompt:
        'A clinic paid ₹1,500 per remote call eight times last year. Your unlimited remote plan costs ₹2,000 each month. Both exclude hardware. The owner asks if switching saves money.',
      outline: 'Annual costs → Limits → Choice',
      model:
        'Last year eight calls cost twelve thousand rupees. Our plan would cost twenty-four thousand a year. At the same usage you’d pay twice as much, and neither option covers hardware. I’d keep paying per call for now. Would predictable costs matter enough to change that decision?',
      phrase: 'At the same usage, you would pay…',
      checks: [
        'I compared costs over the same period.',
        'I explained the hardware exclusion.',
        'I left the cheaper choice open.',
      ],
      retry: 'Now the clinic expects twenty calls. Recalculate both totals and make clear that demand is an estimate.',
    },
    hi: {
      idea: 'कार्डोन किसी प्रस्ताव की कीमत के बदले मिलने वाला फ़ायदा समझाने पर ज़ोर देते हैं।',
      prompt:
        'क्लिनिक ने पिछले साल आठ बार रिमोट मदद ली, हर बार ₹1,500 दिए। आपके प्लान में ₹2,000 महीने में जितनी चाहें कॉल हैं। दोनों में हार्डवेयर शामिल नहीं है। क्या बदलाव से बचत होगी?',
      outline: 'सालाना खर्च → सीमा → विकल्प',
      model:
        'पिछले साल आठ कॉल के बारह हज़ार रुपये लगे। हमारे प्लान के साल के चौबीस हज़ार होंगे। इतनी ही कॉल रहीं तो खर्च दोगुना होगा। दोनों में हार्डवेयर शामिल नहीं है। मेरी राय में अभी हर कॉल का अलग भुगतान बेहतर है। क्या आपके लिए हर महीने एक तय खर्च रखना ज़्यादा ज़रूरी है?',
      phrase: 'इतनी ही कॉल रहीं तो…',
      checks: ['मैंने दोनों का सालाना खर्च बताया।', 'मैंने हार्डवेयर की सीमा साफ़ की।', 'मैंने सस्ता विकल्प खुला रखा।'],
      retry: 'अब बीस कॉल का अनुमान है। दोनों खर्च फिर निकालें और साफ़ कहें कि यह अनुमान है।',
    },
  },
  'social-influence': {
    slug: 'private-choice',
    title: 'Make space for a private decision',
    hindiTitle: 'बिना दबाव के फैसला लेने दें',
    seconds: 45,
    en: {
      idea: 'Greene discusses the pull of social desirability. Here the exercise examines how public attention can create pressure.',
      prompt:
        'At a client workshop the host asks everyone to raise a hand for a paid trial. You are facilitating. A junior attendee looks uncomfortable. Offer a private alternative without singling anyone out.',
      outline: 'Pause → Private option → Clear exit',
      model:
        'Let’s leave the sign-up until after the session. I’ll share the trial price and cancellation terms with everyone. If you’re interested, you can contact me privately. There’s no need to reply, and nobody will be added automatically.',
      phrase: 'There’s no need to decide in the room.',
      checks: [
        'I addressed the whole group.',
        'I named the price information and cancellation terms.',
        'I made silence a safe choice.',
      ],
      retry:
        'The host wants a list of undecided people. Decline politely and suggest an anonymous count of volunteers instead.',
    },
    hi: {
      idea: 'ग्रीन बताते हैं कि दूसरों की दिलचस्पी किसी चीज़ का आकर्षण कैसे बढ़ा सकती है। यहाँ हम समूह के दबाव को पहचानेंगे।',
      prompt:
        'वर्कशॉप में होस्ट पूछता है कि पैसे देकर ट्रायल कौन लेगा और सबको हाथ उठाने को कहता है। एक नया कर्मचारी असहज है। किसी का नाम लिए बिना निजी विकल्प दें।',
      outline: 'रुकें → निजी विकल्प → मना करने की आज़ादी',
      model:
        'अभी हाथ उठाने की ज़रूरत नहीं है। सेशन के बाद मैं सभी को ट्रायल की कीमत और उसे बंद करने की शर्तें भेज दूँगा। दिलचस्पी हो तो आप मुझे अलग से बता सकते हैं। जवाब देना ज़रूरी नहीं है और किसी का नाम अपने आप नहीं जुड़ेगा।',
      phrase: 'अभी फैसला करना ज़रूरी नहीं है।',
      checks: ['मैंने पूरे समूह से बात की।', 'मैंने कीमत और ट्रायल बंद करने की शर्तों का ज़िक्र किया।', 'मैंने जवाब न देने की आज़ादी दी।'],
      retry: 'होस्ट उन लोगों के नाम माँगता है जिन्होंने फैसला नहीं किया। मना करें और सिर्फ़ इच्छुक लोगों की गिनती बताने का सुझाव दें।',
    },
  },
}
function rolePlay(row: string[][]): Exercise {
  const script = (i: number) => {
    const at = (n: number) => row[n]![i]!
    return {
      idea: at(10),
      prompt: at(11),
      model: at(12),
      phrase: at(13),
      checks: [at(14), at(15), at(16)],
      retry: at(7),
      outline: i ? 'तथ्य → असर → अगला कदम' : 'Facts → Impact → Next step',
    }
  }
  return { slug: row[0]![0]!, title: row[9]![0]!, hindiTitle: row[9]![1]!, seconds: 45, en: script(0), hi: script(1) }
}
function track(id: string, order: number, title: string, author: string, url: string, exercises: Exercise[]): Course {
  const scenes: string[][][] = ({ friends, ...conversations } as Record<string, string[][][]>)[id]!
  return {
    id,
    order,
    title,
    summary: author,
    level: 'beginner',
    lessons: [...exercises, extra[id]!, ...scenes.filter((r) => r.length === 17).map(rolePlay)].map(
      ({ slug, title: lessonTitle, hindiTitle, seconds, en, hi }) => ({
        id: 'book-lab/' + id + '/' + slug,
        title: lessonTitle,
        summary: hindiTitle,
        minutes: 10,
        checkedOn: '2026-12-23',
        sources: [{ title: author + ' · ' + title, url }],
        body: en.prompt + '\n\n' + hi.prompt,
        checks: [],
        speaking: {
          scene: scenes.find((r) => r[0]![0] === slug),
          seconds,
          en,
          hi,
          book: { title, author, url, idea: { en: en.idea, hi: hi.idea } },
        },
      }),
    ),
  }
}

export const bookLab: Subject = {
  id: 'book-lab',
  order: 4,
  title: 'Book Lab',
  summary: 'Four books, nineteen conversations · काम की बातचीत का अभ्यास',
  courses: [
    track(
      'friends',
      1,
      'How to Win Friends and Influence People',
      'Dale Carnegie',
      'https://www.simonandschuster.com/books/How-to-Win-Friends-and-Influence-People/Dale-Carnegie/Dale-Carnegie-Books/9780671027032',
      [
        {
          slug: 'listen',
          title: 'Hear the problem behind the ticket',
          hindiTitle: 'टिकट के पीछे की परेशानी सुनें',
          seconds: 30,
          en: {
            idea: 'Carnegie encourages attentive listening. People often reveal what matters when they have room to explain.',
            prompt:
              'A shop owner says, “I’ve restarted twice. Please stop reading the script.” The receipt printer is down and shoppers are waiting. Respond before you troubleshoot.',
            outline: 'Acknowledge → Reflect → Check',
            phrase: 'Have I understood you correctly?',
            model:
              'You’ve already tried restarting twice, and I’m sorry we asked you to repeat it. It sounds like the urgent part is keeping the queue moving while the printer is down. Have I understood you correctly, or is the till also blocking payments?',
            checks: [
              'I acknowledged both restarts.',
              'I named the effect on the queue.',
              'I asked one question and gave the owner room to correct me.',
            ],
            retry: 'Drop the technical advice. Pause after acknowledging the two restarts.',
          },
          hi: {
            idea: 'कार्नेगी ध्यान से सुनने पर ज़ोर देते हैं। सामने वाले को बोलने का मौका मिले तो असली चिंता समझ में आती है।',
            prompt:
              'दुकानदार कहते हैं, “दो बार रीस्टार्ट कर चुका हूँ। अब वही बातें मत दोहराइए।” रसीद का प्रिंटर बंद है और ग्राहक लाइन में हैं। हल बताने से पहले जवाब दें।',
            outline: 'बात मानें → असर दोहराएँ → पुष्टि करें',
            phrase: 'क्या मैंने आपकी बात सही समझी?',
            model:
              'आप पहले ही दो बार रीस्टार्ट कर चुके हैं। माफ़ कीजिए, हमने आपसे फिर वही करने को कहा। लगता है अभी सबसे ज़रूरी है कि प्रिंटर बंद होने पर भी लाइन आगे बढ़ती रहे। क्या मैंने सही समझा, या पैसे लेने में भी दिक्कत हो रही है?',
            checks: [
              'दोनों बार रीस्टार्ट करने की बात मानी।',
              'लाइन पर पड़ रहा असर बताया।',
              'एक सवाल पूछकर सुधार की गुंजाइश छोड़ी।',
            ],
            retry: 'अभी तकनीकी सलाह हटा दें। दो बार रीस्टार्ट करने की बात के बाद थोड़ा रुकें।',
          },
        },
        {
          slug: 'disagree',
          title: 'Disagree about a restart',
          hindiTitle: 'रीस्टार्ट पर अलग राय रखें',
          seconds: 45,
          en: {
            idea: 'Carnegie suggests respecting another person’s view during disagreement. A shared purpose can keep a difficult conversation open.',
            prompt:
              'At 4:50 a colleague proposes restarting a slow billing server. The shop closes at five and three payments are pending. Offer a different plan without dismissing the colleague.',
            outline: 'Shared goal → Risk → Alternative → Invite',
            phrase: 'I see why you’d suggest that. My concern is…',
            model:
              'I see why you’d restart it. We both want billing back up to speed before closing. My concern is that three payments are still pending, and a restart could leave the cashier unsure which ones went through. Could we check their status first and ask the cashier to confirm the queue is clear? Then we can restart if it’s still slow. Is there a reason we need to act sooner?',
            checks: [
              'I named our common goal.',
              'I described a risk without blaming anyone.',
              'I offered a sequence and invited another view.',
            ],
            retry: 'Replace “That won’t work” with the specific risk to those three payments.',
          },
          hi: {
            idea: 'कार्नेगी असहमति में भी दूसरे की राय की कद्र करने की सलाह देते हैं। साझा मकसद से बात आगे बढ़ सकती है।',
            prompt:
              'पाँच बजे दुकान बंद होगी। अभी दस मिनट बाकी हैं। बिलिंग धीमी है और तीन भुगतान अटके हैं। साथी सर्वर रीस्टार्ट करना चाहते हैं। उनकी बात समझकर अपना विकल्प रखें।',
            outline: 'साझा मकसद → जोखिम → विकल्प → राय',
            phrase: 'आपकी बात समझ में आती है। मेरी चिंता है कि…',
            model:
              'रीस्टार्ट करने की बात समझ में आती है। हम दोनों चाहते हैं कि दुकान बंद होने से पहले बिलिंग ठीक हो जाए। मेरी चिंता उन तीन भुगतानों की है जो अभी अटके हैं। बीच में रीस्टार्ट किया तो कैशियर के लिए तय करना मुश्किल हो सकता है कि कौन सा भुगतान हुआ। पहले उनकी स्थिति जाँच लें और कैशियर से पूछ लें कि कोई बिल बाकी तो नहीं है। फिर भी दिक्कत हो तो रीस्टार्ट करें। क्या अभी तुरंत करने की कोई वजह है?',
            checks: ['साझा मकसद बताया।', 'बिना दोष दिए जोखिम समझाया।', 'विकल्प रखा और साथी की राय पूछी।'],
            retry: '“ऐसा नहीं चलेगा” की जगह तीन भुगतानों पर पड़ने वाला असर बताएँ।',
          },
        },
      ],
    ),
    track(
      'human-nature',
      2,
      'The Laws of Human Nature',
      'Robert Greene',
      'https://www.penguinrandomhouse.com/books/317474/the-laws-of-human-nature-by-robert-greene/9780143111375/',
      [
        {
          slug: 'assumptions',
          title: 'Check an assumption about silence',
          hindiTitle: 'चुप्पी का मतलब पूछें',
          seconds: 30,
          en: {
            idea: 'Greene explores how motives can be hard to see. An outward action alone may leave several explanations open.',
            prompt:
              'A client hasn’t replied to a migration plan sent Tuesday. Your colleague says they’ve lost interest. Leave the client a short message that checks what they need.',
            outline: 'Observation → Uncertainty → Open question',
            phrase: 'What, if anything, would help you decide?',
            model:
              'I sent the migration plan on Tuesday and haven’t heard back. I’m not sure whether the timing works for you. What would help you decide on the next step? If the move is on hold, that’s fine too. We can leave the schedule open.',
            checks: [
              'I gave a date and an observable fact.',
              'I avoided guessing the client’s motive.',
              'I asked a question that allowed a pause or a change of plan.',
            ],
            retry: 'Remove “You must be busy.” Ask what changed, then leave space.',
          },
          hi: {
            idea: 'ग्रीन बताते हैं कि किसी के व्यवहार के पीछे की वजह हमेशा साफ़ नहीं दिखती। एक ही बात के कई कारण हो सकते हैं।',
            prompt:
              'मंगलवार को क्लाइंट को डेटा शिफ़्ट करने की योजना भेजी थी। जवाब नहीं आया। साथी मानते हैं कि अब उनकी दिलचस्पी नहीं है। क्लाइंट के लिए छोटा संदेश छोड़ें।',
            outline: 'तथ्य → अनिश्चितता → खुला सवाल',
            phrase: 'फ़ैसला लेने में किस बात से मदद मिलेगी?',
            model:
              'मैंने मंगलवार को डेटा शिफ़्ट करने की योजना भेजी थी। अभी जवाब नहीं मिला है। पता नहीं जो समय हमने सुझाया था वह आपके लिए ठीक है या नहीं। अगला कदम तय करने में किस बात से मदद मिलेगी? अगर काम अभी रोकना है तो कोई दिक्कत नहीं। तारीख़ बाद में रख लेंगे।',
            checks: [
              'तारीख़ और जो हुआ वही बताया।',
              'जवाब न आने की वजह खुद नहीं तय की।',
              'सवाल ऐसा रखा कि काम रोकना भी ठीक लगे।',
            ],
            retry: '“आप ज़रूर व्यस्त होंगे” हटा दें। एक सवाल पूछकर रुकें।',
          },
        },
        {
          slug: 'pause',
          title: 'Stay composed when blamed',
          hindiTitle: 'आरोप सुनकर संभलकर जवाब दें',
          seconds: 30,
          en: {
            idea: 'Greene describes how emotions can steer judgment before we notice. A pause can make that first reaction easier to examine.',
            prompt:
              '“Your patch broke payroll!” The patch went live at nine. The first failure was reported at 9:10. You have no evidence of a cause yet. Take a breath and answer the payroll lead.',
            outline: 'Pause → Impact → Known facts → Check',
            phrase: 'The timing is worth checking. We haven’t confirmed the cause.',
            model:
              'I understand payroll is blocked and you need an answer quickly. The patch went live at nine and the first report came ten minutes later. The timing is worth checking. We haven’t confirmed the cause. I’ll compare the payroll errors with the deployment logs and call you back by 9:30.',
            checks: [
              'I paused and acknowledged the disruption.',
              'I separated the timeline from the cause.',
              'I named a check and a callback time.',
            ],
            retry: 'Make the first sentence about payroll. Keep your voice level when you give the times.',
          },
          hi: {
            idea: 'ग्रीन के अनुसार भावनाएँ हमारे फ़ैसले को प्रभावित कर सकती हैं। थोड़ा रुकने से पहली प्रतिक्रिया पर गौर करने का समय मिलता है।',
            prompt:
              '“आपके अपडेट से वेतन का काम रुक गया!” अपडेट नौ बजे हुआ। पहली शिकायत नौ बजकर दस मिनट पर आई। वजह अभी साफ़ नहीं है। एक साँस लेकर जवाब दें।',
            outline: 'रुकें → असर → तथ्य → जाँच',
            phrase: 'समय को देखते हुए जाँच ज़रूरी है। वजह अभी तय नहीं हुई है।',
            model:
              'वेतन का काम अटका है और आपको जल्दी जवाब चाहिए। अपडेट नौ बजे हुआ था और पहली शिकायत दस मिनट बाद आई। समय को देखते हुए जाँच ज़रूरी है। अभी वजह पक्की नहीं है। अपडेट के लॉग और वेतन सिस्टम की गड़बड़ी का मिलान करके साढ़े नौ बजे तक आपको फ़ोन करूँगा।',
            checks: ['रुककर काम पर असर की बात मानी।', 'समय और वजह अलग रखे।', 'जाँच और फ़ोन करने का समय बताया।'],
            retry: 'पहले वेतन का ज़िक्र करें। समय बताते हुए आवाज़ में जल्दबाज़ी न आने दें।',
          },
        },
      ],
    ),
    track('sell-or-be-sold', 3, 'Sell or Be Sold', 'Grant Cardone', 'https://grantcardone.com/sell-or-be-sold/', [
      {
        slug: 'value',
        title: 'Discover the customer’s real problem',
        hindiTitle: 'ग्राहक की असली परेशानी समझें',
        seconds: 45,
        en: {
          idea: 'Cardone treats presenting the value of an idea as an everyday selling skill, including when proposing a service.',
          prompt:
            'A print shop asks whether your monthly IT plan is worth two thousand rupees. You offer remote support during business hours. Physical printer repairs are excluded. Find out what actually delays orders.',
          outline: 'Ask → Understand cost → Test the fit',
          phrase: 'Which interruption costs you the most time?',
          model:
            'Before I suggest anything, could you walk me through the last order that went out late? Where did things get stuck? I’d like to understand how much time you lost and how you got back to work.',
          checks: [
            'I asked for a real example of lost time.',
            'I explained the price and limits clearly.',
            'I named a situation where the plan might not help.',
          ],
          retry: 'Ask the opening question and wait. Then imagine the owner says “hardware” and adjust your answer.',
        },
        hi: {
          idea: 'कार्डोन के अनुसार किसी सुझाव का फ़ायदा समझाना रोज़मर्रा की बिक्री का हिस्सा है। यह बात सेवा का प्रस्ताव रखने पर भी लागू होती है।',
          prompt:
            'एक प्रिंटिंग की दुकान के मालिक पूछते हैं कि हर महीने दो हज़ार रुपये का आईटी प्लान लेना ठीक रहेगा या नहीं। इसमें काम के समय ऑनलाइन मदद मिलती है। प्रिंटर की मरम्मत इसमें शामिल नहीं है। पहले समझें कि ऑर्डर कहाँ अटकते हैं।',
          outline: 'सवाल → नुकसान → सही विकल्प',
          phrase: 'किस दिक्कत में आपका सबसे ज़्यादा समय जाता है?',
          model:
            'कोई सुझाव देने से पहले एक बात समझ लूँ। पिछली बार जब ऑर्डर देर से गया, तब क्या हुआ था? काम कहाँ अटका था? कितना समय गया और फिर काम कैसे शुरू हुआ?',
          checks: ['देरी का एक असली उदाहरण माँगा।', 'दाम और सेवा की सीमा बताई।', 'बताया कि प्लान कब काम नहीं आएगा।'],
          retry: 'पहले सवाल के बाद रुकें। मान लें कि जवाब “मरम्मत” है। अब उसी हिसाब से बात आगे बढ़ाएँ।',
        },
      },
      {
        slug: 'accept-no',
        title: 'Close the call after a clear no',
        hindiTitle: 'इनकार सुनकर बातचीत पूरी करें',
        seconds: 30,
        en: {
          idea: 'Cardone frames objections as part of selling.',
          prompt:
            'A clinic declines your backup add-on and asks for no more sales calls. Their existing support contract continues. Close the call without another pitch.',
          outline: 'Accept → Confirm scope → Close',
          phrase: 'Understood. We’ll leave your current service as it is.',
          model:
            'Understood. We won’t add the backup service or change your bill. Your current support agreement stays in place, and you can still use the usual help desk for technical issues. I’ll record your request for no more sales calls. Thanks for giving me a clear answer today.',
          checks: [
            'I accepted the refusal without asking for a reason.',
            'I confirmed what stays unchanged.',
            'I respected the request for no more sales calls and ended the conversation.',
          ],
          retry: 'Remove “one last offer” entirely. Let your thanks be the final sentence.',
        },
        hi: {
          idea: 'कार्डोन बिक्री में आपत्तियों की भूमिका पर चर्चा करते हैं।',
          prompt:
            'क्लिनिक ने अतिरिक्त बैकअप सेवा लेने से मना किया है और कहा है कि बिक्री के लिए फिर फ़ोन न करें। पुराना सपोर्ट जारी रहेगा। बिना नया प्रस्ताव दिए बात पूरी करें।',
          outline: 'फ़ैसला मानें → स्थिति साफ़ करें → विदा लें',
          phrase: 'ठीक है। आपकी मौजूदा सेवा पहले की तरह चलेगी।',
          model:
            'ठीक है। हम बैकअप सेवा नहीं जोड़ेंगे और आपके बिल में कोई बदलाव नहीं होगा। आपका मौजूदा सपोर्ट जारी रहेगा। तकनीकी दिक्कत के लिए आप पहले की तरह हेल्प डेस्क से संपर्क कर सकते हैं। मैं दर्ज कर दूँगा कि बिक्री के लिए आपको दोबारा फ़ोन न किया जाए। अपना फ़ैसला साफ़ बताने के लिए धन्यवाद।',
          checks: [
            'बिना वजह पूछे इनकार स्वीकार किया।',
            'बताया कि पुरानी सेवा और बिल वही रहेंगे।',
            'आगे बिक्री के फ़ोन रोकने की बात मानकर बातचीत पूरी की।',
          ],
          retry: '“बस एक आख़िरी ऑफ़र” पूरी तरह हटा दें। धन्यवाद कहकर बात ख़त्म करें।',
        },
      },
    ]),
    track(
      'social-influence',
      4,
      'The Art of Seduction',
      'Robert Greene',
      'https://www.penguinrandomhouse.com/books/286423/the-art-of-seduction-by-robert-greene/9780142001196/',
      [
        {
          slug: 'pressure',
          title: 'Spot pressure in a vendor pitch',
          hindiTitle: 'बातों में छिपा दबाव पहचानें',
          seconds: 30,
          en: {
            idea: 'Greene examines indirect influence through attention and appeal. Read critically, this raises a question about what is shaping our choices.',
            prompt:
              'A vendor calls you their “most forward-thinking client” and asks you to approve a migration today. There is no written rollback plan. Respond politely without guessing their motives.',
            outline: 'Notice praise → Ask for evidence → Keep the decision open',
            phrase: 'Thanks for saying that. We still need to review…',
            model:
              'Thanks for saying that. We still need to review how we’d get back to the current system if the move failed. Please send the rollback plan and the full cost in writing. We’ll review both with our team before making a decision. I can’t approve the move today.',
            checks: [
              'I acknowledged the compliment without treating it as evidence.',
              'I requested the missing written plan.',
              'I declined the deadline without accusing the vendor.',
            ],
            retry: 'Replace any guess about the salesperson’s intent with the document you need.',
          },
          hi: {
            idea: 'ग्रीन ध्यान और आकर्षण के ज़रिए पड़ने वाले अप्रत्यक्ष असर की चर्चा करते हैं। इसे पढ़ते हुए हम पूछ सकते हैं कि हमारे फ़ैसले पर किस बात का असर है।',
            prompt:
              'वेंडर कहता है, “आप जैसे दूरदर्शी ग्राहक कम ही मिलते हैं।” वह आज ही नए सिस्टम की मंज़ूरी चाहता है। पुराने सिस्टम पर लौटने की लिखित योजना नहीं मिली है। उसकी नीयत पर टिप्पणी किए बिना जवाब दें।',
            outline: 'तारीफ़ सुनें → सबूत माँगें → फ़ैसला रोकें',
            phrase: 'तारीफ़ के लिए शुक्रिया। अभी हमें यह देखना है कि…',
            model:
              'तारीफ़ के लिए शुक्रिया। अभी हमें यह देखना है कि अगर नया सिस्टम नहीं चला तो पुराने पर कैसे लौटेंगे। कृपया उसकी योजना और पूरा ख़र्च लिखकर भेज दें। दोनों चीज़ें टीम के साथ देखने के बाद ही फ़ैसला होगा। आज मंज़ूरी देना संभव नहीं है।',
            checks: [
              'तारीफ़ स्वीकार की, उसे सबूत नहीं माना।',
              'लिखित योजना माँगी।',
              'बिना आरोप लगाए आज की समय सीमा से इनकार किया।',
            ],
            retry: 'वेंडर की नीयत का अंदाज़ा लगाने की जगह बताएँ कि आपको किस काग़ज़ की ज़रूरत है।',
          },
        },
        {
          slug: 'interest',
          title: 'Show interest without pressure',
          hindiTitle: 'बिना दबाव डाले दिलचस्पी दिखाएँ',
          seconds: 30,
          en: {
            idea: 'Greene describes the influence of focused attention.',
            prompt:
              'A teammate made a handover checklist that helped you catch a missed backup. You’re curious how they designed it. They are leaving for the day. Thank them without creating an obligation.',
            outline: 'Specific detail → Effect → Optional question',
            phrase: 'If you feel like sharing another time, I’d be interested in…',
            model:
              'That last backup check on your handover sheet caught a missed job on my shift. Thanks for including it. If you feel like sharing another time, I’d be interested in how you chose which checks to keep. No need to stay back or prepare anything. Have a good evening.',
            checks: [
              'I mentioned a real detail and its effect.',
              'I made my curiosity explicit without requesting a favour.',
              'I gave them a comfortable way to leave without answering.',
            ],
            retry: 'Imagine they say “I need to go.” End with thanks and let them leave.',
          },
          hi: {
            idea: 'ग्रीन बताते हैं कि किसी पर ख़ास ध्यान देने से असर पड़ सकता है।',
            prompt:
              'साथी की शिफ़्ट वाली चेकलिस्ट से आपको पता चला कि एक बैकअप छूट गया था। आप जानना चाहते हैं कि उन्होंने सूची कैसे बनाई। वे अभी घर जा रहे हैं। ऐसा धन्यवाद दें कि उन्हें रुकना न पड़े।',
            outline: 'ख़ास बात → फ़ायदा → जवाब देने की आज़ादी',
            phrase: 'अगर कभी बताने का मन हो तो जानना अच्छा लगेगा…',
            model:
              'आपकी चेकलिस्ट में आख़िर में जो बैकअप की जाँच है, उससे मेरी शिफ़्ट में एक छूटा हुआ बैकअप पकड़ में आ गया। उसे जोड़ने के लिए शुक्रिया। अगर कभी बताने का मन हो तो जानना अच्छा लगेगा कि आपने कैसे तय किया कि कौन सी जाँच रखें। अभी रुकने या कुछ तैयार करने की ज़रूरत नहीं है। आराम से जाइए।',
            checks: [
              'काम की एक ख़ास बात और उसका असर बताया।',
              'दिलचस्पी जताई, बदले में कोई काम नहीं माँगा।',
              'बिना जवाब दिए जाने की गुंजाइश रखी।',
            ],
            retry: 'मान लें जवाब मिला, “मुझे अभी जाना है।” शुक्रिया कहकर बात वहीं पूरी करें।',
          },
        },
      ],
    ),
  ],
}
