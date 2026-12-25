import type { Language, Session } from '../../services/discovery'

export function conversation(language: Language, session: Session) {
  const t = (en: string, hi: string) => (language === 'en' ? en : hi)
  const openings = {
    ask: t('What happened the last time an order ran late?', 'पिछली बार जब ऑर्डर देर से गया तो क्या हुआ था?'),
    pitch: t('Our plan is cheaper than most providers.', 'हमारा प्लान ज़्यादातर कंपनियों से सस्ता है।'),
    promise: t('You’ll definitely recover the monthly cost.', 'आपके पैसे हर महीने ज़रूर वसूल हो जाएँगे।'),
  }
  const openingsFeedback = {
    ask: t(
      'You invited a story. Listen for the exact point where work stopped before asking about cost.',
      'आपने अनुभव पूछा। ख़र्च की बात से पहले सुनें कि काम कहाँ रुका।',
    ),
    pitch: t(
      'The owner asks, “Cheaper for what?” You compared prices before knowing the problem. Acknowledge that and ask about the last delay.',
      'मालिक पूछते हैं, “किस चीज़ के लिए सस्ता?” आपने परेशानी जाने बिना दाम की तुलना की। यह मानकर पिछली देरी के बारे में पूछें।',
    ),
    promise: t(
      '“Will you put that guarantee in writing?” You can’t predict savings yet. Withdraw the promise before asking about lost time.',
      '“क्या आप लिखकर देंगे?” अभी बचत का अंदाज़ा नहीं है। पहले गारंटी वापस लें, फिर पूछें कि कितना समय गया।',
    ),
  }
  const reply = {
    ask: t(
      'Last month the design app froze. We waited half a day for a technician.',
      'पिछले महीने डिज़ाइन का ऐप अटक गया। टेक्नीशियन के इंतज़ार में आधा दिन निकल गया।',
    ),
    pitch: t(
      'I care more about time. The app froze just before closing and nobody was available until morning.',
      'मुझे समय की ज़्यादा फ़िक्र है। दुकान बंद होने से ठीक पहले ऐप अटक गया। सुबह तक कोई नहीं मिला।',
    ),
    promise: t(
      'We rarely have trouble. One software failure cost half a day last year. How would I save every month?',
      'दिक्कत कभी-कभार ही आती है। पिछले साल एक बार सॉफ़्टवेयर बंद हुआ तो आधा दिन गया। हर महीने बचत कैसे होगी?',
    ),
  }
  const follow = {
    ask: t('Was it fixed remotely, or did someone need to come in?', 'क्या दूर से ठीक हो गया या किसी को दुकान आना पड़ा?'),
    pitch: t('When do you most need someone available?', 'आपको सबसे ज़्यादा मदद किस समय चाहिए?'),
    promise: t('How often have you needed paid help since then?', 'उसके बाद कितनी बार पैसे देकर मदद लेनी पड़ी?'),
  }
  const responses = {
    probe: follow[session.opening],
    assume: t('Then a subscription would have prevented that delay.', 'तो हमारा प्लान होता तो यह देरी नहीं होती।'),
    decline: t('Would you prefer to leave it here?', 'क्या आप अभी बात यहीं ख़त्म करना चाहेंगे?'),
  }
  const evidence = {
    ask: t(
      'They fixed it remotely at noon. But two thousand a month sounds expensive.',
      'दोपहर में उन्होंने दूर से ही ठीक कर दिया। लेकिन हर महीने दो हज़ार रुपये ज़्यादा लगते हैं।',
    ),
    pitch: t(
      'We need help after eight at night. Why pay for daytime cover?',
      'हमें रात आठ बजे के बाद मदद चाहिए। दिन की सेवा का पैसा क्यों दें?',
    ),
    promise: t('Just once in a year. Why pay every month?', 'साल में बस एक बार। हर महीने पैसे क्यों दें?'),
  }
  const objection = {
    probe: evidence[session.opening],
    assume: t(
      'How can you guarantee that? I’m not paying for a promise.',
      'आप इसकी गारंटी कैसे दे सकते हैं? मैं वादे के लिए पैसे नहीं दूँगा।',
    ),
    decline: t('Yes, let’s stop here. Please don’t follow up.', 'हाँ, अभी रहने दीजिए। इस बारे में दोबारा फ़ोन मत कीजिए।'),
  }
  const informed = {
    ask: t(
      'Let’s compare what you paid last year with the annual fee of 24,000 rupees. Would that help?',
      'पिछले साल का ख़र्च और साल की चौबीस हज़ार रुपये की फ़ीस मिलाकर देखें? क्या इससे मदद मिलेगी?',
    ),
    pitch: t(
      'Our hours don’t cover that shift. I’d look for evening support.',
      'उस वक़्त हमारी सेवा बंद रहती है। शाम की सेवा देखना बेहतर होगा।',
    ),
    promise: t(
      'For one call a year, paying per visit may suit you better.',
      'साल में एक बार के लिए शायद ज़रूरत पड़ने पर पैसे देना बेहतर है।',
    ),
  }
  const choices = {
    compare:
      session.response === 'assume'
        ? t(
            'I overstated that. We can’t promise zero downtime. May I check what the fix involved?',
            'मैंने बढ़ा-चढ़ाकर कहा। काम कभी नहीं रुकेगा, यह वादा नहीं कर सकते। पूछ सकता हूँ कि पिछली बार क्या ठीक करना पड़ा?',
          )
        : informed[session.opening],
    push: t('Let’s sign up now and work out the details later.', 'अभी प्लान ले लीजिए। बाकी बातें बाद में देख लेंगे।'),
    close: t(
      'Understood. I’ll leave it there and won’t call again about this.',
      'ठीक है। बात यहीं ख़त्म करते हैं। इस बारे में फिर फ़ोन नहीं करूँगा।',
    ),
  }
  const feedback = {
    compare:
      session.response === 'assume'
        ? t(
            'You corrected the claim and asked permission. The owner agrees to explain.',
            'आपने दावा सुधारा और अनुमति ली। मालिक अब बताने को तैयार हैं।',
          )
        : session.opening === 'ask'
          ? t(
              'The owner agrees to compare costs. A remote fix is possible, but the saving is still uncertain.',
              'मालिक ख़र्च की तुलना के लिए तैयार हैं। दूर से मदद संभव है लेकिन बचत अभी तय नहीं है।',
            )
          : t(
              'You identified a mismatch. The owner decides to keep paying per visit.',
              'आपने ज़रूरत और सेवा का फ़र्क पहचाना। मालिक अभी हर बार अलग से भुगतान करेंगे।',
            ),
    push: t(
      'The owner ends the call. You skipped their concern. Respect the refusal and do not call back.',
      'मालिक ने फ़ोन रख दिया। उनकी चिंता अनसुनी रह गई। उनका इनकार मानें और फिर फ़ोन न करें।',
    ),
    close:
      session.response === 'decline'
        ? t('You respected a clear no. The conversation is over.', 'आपने साफ़ इनकार स्वीकार किया। बातचीत पूरी हुई।')
        : t(
            'The conversation ends without pressure. The concern was a question, so you could also have answered it before closing.',
            'बात बिना दबाव के पूरी हुई। सवाल का जवाब देकर भी बात ख़त्म कर सकते थे।',
          ),
  }
  const ended =
    session.objection !== 'compare' ||
    session.response === 'decline' ||
    (session.response === 'probe' && session.opening !== 'ask')
  const change = ended
    ? t('A different shop calls the next day.', 'अगले दिन दूसरी दुकान से फ़ोन आता है।')
    : t('The same owner adds a detail.', 'वही मालिक एक और बात बताते हैं।')
  const hardware = t(
    'Our biggest delays happen when the printer rollers wear out. Can your team replace them?',
    'सबसे ज़्यादा देरी तब होती है जब प्रिंटर के रोलर घिस जाते हैं। क्या आपकी टीम उन्हें बदल सकती है?',
  )
  const checks = [
    t('I asked what happened before recommending anything.', 'सुझाव देने से पहले पूछा कि क्या हुआ था।'),
    t('I checked when or how the problem was fixed.', 'पूछा कि समस्या कब या कैसे ठीक हुई।'),
    t('I acknowledged the concern without promising savings.', 'बचत का वादा किए बिना चिंता समझी।'),
    t('I explained that physical repairs are excluded.', 'साफ़ बताया कि मशीन की मरम्मत शामिल नहीं है।'),
    t('I let the owner decline without pressure.', 'मालिक को बिना दबाव मना करने दिया।'),
  ]
  const targets = [
    t('Ask two questions before mentioning the plan.', 'प्लान का ज़िक्र करने से पहले दो सवाल पूछें।'),
    t('Pause after my first question and listen.', 'पहले सवाल के बाद रुककर सुनें।'),
    t('State one limit and offer a better option.', 'सेवा की एक सीमा और बेहतर विकल्प बताएँ।'),
  ]
  return {
    t,
    openings,
    openingFeedback: openingsFeedback[session.opening],
    reply: reply[session.opening],
    responses,
    objection: objection[session.response],
    choices,
    feedback: feedback[session.objection],
    change,
    hardware,
    checks,
    targets,
  }
}
