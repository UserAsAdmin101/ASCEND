import type { Lesson, SpeakingDrill, Subject } from '../../src/content/types'

function lesson(slug: string, title: string, summary: string, speaking: SpeakingDrill): Lesson {
  const interview = slug.startsWith('interview-')
  return {
    id: 'speaking/workplace/' + slug,
    title,
    summary,
    minutes: 5,
    speaking,
    body: speaking.en.prompt + '\n\n' + speaking.hi.prompt,
    checks: [],
    checkedOn: '2026-12-23',
    sources: [
      interview
        ? {
            title: "British Council · You're Hired",
            url: 'https://learnenglish.britishcouncil.org/free-resources/business/youre-hired',
          }
        : {
            title: 'British Council · B1 speaking',
            url: 'https://learnenglish.britishcouncil.org/free-resources/speaking/b1',
          },
    ],
  }
}

export const speaking: Subject = {
  id: 'speaking',
  title: 'Speaking & Communication',
  summary: 'Practice IT updates, meetings and interviews in business English and Hindi · हिन्दी में भी अभ्यास करें।',
  order: 3,
  courses: [
    {
      id: 'workplace',
      title: 'Speak at work · काम की बातचीत',
      summary: 'Try Hindi first, then express the same idea in your own English. पहले बात समझें, फिर अपने शब्दों में बोलें।',
      level: 'beginner',
      order: 1,
      lessons: [
        lesson('issue-update', 'Give an IT issue update', 'समस्या की जानकारी दें · Separate facts from estimates.', {
          seconds: 45,
          en: {
            prompt:
              'Your manager calls. Since 10:15, twelve remote staff have reported VPN failures. Office staff are unaffected. Internet access works. You sent logs to the network team. The cause is unknown. Give your next update by 11.',
            outline: 'Issue → Impact → Action → Next update',
            model:
              'Since 10:15 this morning, twelve employees have reported that they can’t connect to the VPN. They can’t reach our internal tools from home. Staff in the office are unaffected. We’ve confirmed that internet access works and sent the error logs to the network team. The network team is checking those logs for the cause, so I can’t give you a reliable fix time yet. I’ll update you by 11, even if the issue is still open.',
            phrase: 'We’ve confirmed… / We’re still investigating…',
            checks: [
              'I opened with the VPN issue and the number affected.',
              'I distinguished remote staff from office staff.',
              'A listener could repeat what the network team is checking and what remains unknown.',
              'I promised an update by 11, not a fix.',
            ],
            retry: 'Pause after “twelve employees”. Say “by eleven” slowly enough to write down.',
          },
          hi: {
            prompt:
              'मैनेजर का फ़ोन आया है। सुबह सवा दस से घर से काम कर रहे बारह लोगों का VPN नहीं जुड़ रहा। ऑफिस में सब ठीक है। इंटरनेट चल रहा है। लॉग नेटवर्क टीम को भेज दिए हैं। वजह अभी पता नहीं है। अगला अपडेट ग्यारह बजे तक देना है। स्थिति बताइए।',
            outline: 'समस्या → असर → कार्रवाई → अगला अपडेट',
            model:
              'आज सुबह सवा दस बजे से बारह लोगों ने बताया है कि उनका VPN कनेक्ट नहीं हो रहा है। इस वजह से वे घर से कंपनी के टूल इस्तेमाल नहीं कर पा रहे हैं। ऑफिस में काम करने वालों पर असर नहीं पड़ा है। हमने जाँच की है कि इंटरनेट चल रहा है और एरर लॉग नेटवर्क टीम को भेज दिए हैं। टीम लॉग जाँच रही है। अभी वजह पता नहीं चली है, इसलिए ठीक होने का समय बताना मुश्किल है। समस्या बनी रही तो भी ग्यारह बजे तक आपको अगला अपडेट मिल जाएगा।',
            phrase: 'हमने जाँच की है कि… / अभी पता लगाया जा रहा है कि…',
            checks: [
              'शुरुआत में VPN और बारह लोगों का ज़िक्र किया।',
              'घर और ऑफिस की स्थिति अलग-अलग बताई।',
              'सुनने वाला बता सकता है कि नेटवर्क टीम क्या जाँच रही है और क्या अभी पता नहीं है।',
              'ग्यारह बजे तक अपडेट देने की बात कही, समस्या ठीक करने की नहीं।',
            ],
            retry: '“बारह लोगों” के बाद थोड़ा रुकें। “ग्यारह बजे तक” साफ़ और धीरे बोलें।',
          },
        }),
        lesson('clarify', 'Clarify a request', 'काम शुरू करने से पहले बात साफ़ करें · Ask a precise question.', {
          seconds: 30,
          en: {
            prompt:
              'A manager asks for “the ticket report by Friday”. Find out whether they need open tickets or all tickets, and confirm a delivery time.',
            outline: 'Restate → Ask → Confirm',
            model:
              'Just to check, you need the support ticket report by Friday. Would you like all tickets from this week or just the ones still open? I can send a summary by noon on Friday. Would that give you enough time before your meeting?',
            phrase: 'Just to check… / Would you like A or B?',
            checks: [
              'I repeated the request briefly.',
              'I gave two concrete options.',
              'I proposed a time and waited for confirmation.',
            ],
            retry: 'Say the two choices with equal emphasis. Leave a pause for the answer.',
          },
          hi: {
            prompt:
              'मैनेजर ने कहा, “शुक्रवार तक टिकटों की रिपोर्ट भेज देना।” पता कीजिए कि सारे टिकट चाहिए या सिर्फ़ खुले हुए। भेजने का समय भी तय कीजिए।',
            outline: 'बात दोहराएँ → विकल्प पूछें → समय तय करें',
            model:
              'एक बात पक्की कर लूँ। आपको शुक्रवार तक सपोर्ट टिकटों की रिपोर्ट चाहिए। इसमें इस हफ़्ते के सारे टिकट रखें या सिर्फ़ वे जो अभी खुले हैं? शुक्रवार दोपहर बारह बजे तक रिपोर्ट भेजना ठीक रहेगा? मीटिंग से पहले आपको उसे देखने का समय मिल जाएगा?',
            phrase: 'एक बात पक्की कर लूँ… / आपको ये चाहिए या वो?',
            checks: ['ज़रूरत कम शब्दों में दोहराई।', 'दोनों विकल्प साफ़ रखे।', 'समय बताकर पुष्टि माँगी।'],
            retry: 'दोनों विकल्पों पर बराबर ज़ोर दें। सवाल के बाद जवाब के लिए रुकें।',
          },
        }),
        lesson('recommend', 'Make a meeting recommendation', 'मीटिंग में सुझाव दें · Support a proposal with numbers.', {
          seconds: 60,
          en: {
            prompt:
              'Your team handles twenty password resets a week at ten minutes each. A self-service tool is available. Your manager worries it will confuse staff. Ask to try it in one department for two weeks.',
            outline: 'Proposal → Evidence → Concern → Decision',
            model:
              'I’d recommend a two-week pilot of self-service password resets in one department. We handle about twenty resets a week. At ten minutes each, that takes more than three hours of support time every week. Some people may find the new process confusing. We could give them a short guide and keep the help desk available throughout the pilot. After two weeks, we could compare the number of reset requests with the previous two weeks and ask staff what was difficult. Could we choose a department today and agree to start the pilot?',
            phrase: 'I’d recommend… / One concern is… / Could we agree to…?',
            checks: [
              'I led with the pilot size and duration.',
              'I explained the time cost without promising savings.',
              'I addressed confusion with a practical safeguard.',
              'I asked for a specific decision.',
            ],
            retry: 'Pause after the proposal. Stress “three hours” once. End on the decision and stop.',
          },
          hi: {
            prompt:
              'हर हफ़्ते बीस पासवर्ड रीसेट करने पड़ते हैं। एक में दस मिनट लगते हैं। लोग खुद भी पासवर्ड बदल सकते हैं, लेकिन मैनेजर को लगता है कि नया तरीका मुश्किल लगेगा। एक विभाग में दो हफ़्ते इसे आज़माने की मंज़ूरी माँगिए।',
            outline: 'सुझाव → आँकड़े → चिंता → फ़ैसला',
            model:
              'मेरा सुझाव है कि हम एक विभाग में दो हफ़्ते के लिए लोगों को खुद अपना पासवर्ड रीसेट करने का विकल्प दें। अभी हर हफ़्ते करीब बीस रिक्वेस्ट आती हैं। हर बार दस मिनट लगते हैं, यानी हफ़्ते में तीन घंटे से ज़्यादा। कुछ लोगों को नया तरीका मुश्किल लग सकता है। उनके लिए छोटी सी गाइड बना सकते हैं और इस दौरान हेल्प डेस्क भी चालू रख सकते हैं। दो हफ़्ते बाद हम पिछले दो हफ़्तों से रिक्वेस्ट की संख्या की तुलना करेंगे और लोगों से पूछेंगे कि कहाँ दिक्कत हुई। क्या हम आज एक विभाग चुनकर इसे शुरू करने की मंज़ूरी दे सकते हैं?',
            phrase: 'मेरा सुझाव है… / एक चिंता है… / क्या हम तय कर सकते हैं कि…?',
            checks: [
              'पहले ही एक विभाग और दो हफ़्ते की बात कही।',
              'समय का हिसाब समझाया, बचत की गारंटी नहीं दी।',
              'चिंता समझकर मदद का तरीका बताया।',
              'एक साफ़ फ़ैसला माँगा।',
            ],
            retry: 'सुझाव के बाद रुकें। “तीन घंटे” पर एक बार ज़ोर दें। आख़िरी सवाल के बाद जवाब का इंतज़ार करें।',
          },
        }),
        lesson('challenge', 'Respond to a challenge', 'आपत्ति का जवाब दें · Disagree without sounding defensive.', {
          seconds: 30,
          en: {
            prompt:
              'Someone interrupts the reset pilot discussion. “What if nobody uses it?” Acknowledge the risk and explain how you would decide whether to continue.',
            outline: 'Acknowledge → Test → Decision',
            model:
              'That’s a fair concern. We could count how many people try the tool and ask anyone who still calls support what got in the way. If very few people use it, I’d pause the rollout and address the main obstacle before we try again.',
            phrase: 'That’s a fair concern. / If that happens, I’d…',
            checks: [
              'I acknowledged the concern before answering.',
              'I named something we could measure.',
              'I explained what would make me pause.',
            ],
            retry: 'Take one breath before replying. Replace “obviously” with one piece of evidence.',
          },
          hi: {
            prompt:
              'मीटिंग में कोई पूछता है, “अगर किसी ने भी नया तरीका नहीं अपनाया तो?” चिंता स्वीकार करें और बताइए कि आगे बढ़ने का फ़ैसला कैसे लेंगे।',
            outline: 'चिंता समझें → जाँचें → फ़ैसला लें',
            model:
              'आपकी चिंता सही है। हम देख सकते हैं कि कितने लोगों ने नया तरीका आज़माया। जो लोग अब भी सपोर्ट को फ़ोन करते हैं, उनसे पूछेंगे कि कहाँ दिक्कत हुई। अगर बहुत कम लोगों ने इसे अपनाया, तो दूसरे विभागों में इसे रोककर पहले उस दिक्कत को दूर करेंगे।',
            phrase: 'आपकी चिंता सही है। / ऐसा हुआ तो हम…',
            checks: ['जवाब देने से पहले चिंता स्वीकार की।', 'बताया कि क्या मापेंगे।', 'बताया कि कब आगे बढ़ना रोकेंगे।'],
            retry: 'जवाब से पहले एक साँस लें। “ज़ाहिर सी बात है” कहने के बजाय एक ठोस वजह दें।',
          },
        }),
        lesson(
          'interview-intro',
          'Introduce yourself in an interview',
          'इंटरव्यू में परिचय दें · Connect a skill to the role.',
          {
            seconds: 45,
            en: {
              prompt:
                'You are interviewing for application support. Use a real project or practice lab. Explain one problem you enjoy solving and why this role fits. Adapt the sample to your own experience.',
              outline: 'Current focus → Example → Fit',
              model:
                'I’m building my skills in application support. I particularly enjoy working out why something that worked yesterday fails today. In a practice lab, I traced a startup failure to an incorrect configuration path. I checked the logs, corrected the path and restarted the application to verify the fix. I also wrote down the steps so someone else could repeat them. This role interests me because it combines troubleshooting with explaining the solution to users.',
              phrase: 'I’m building my skills in… / A recent example is…',
              checks: [
                'I named my current focus in one sentence.',
                'I gave a true example and identified practice work honestly.',
                'I linked my experience to the role.',
              ],
              retry: 'Drop the list of tools. Slow down on the action you personally took.',
            },
            hi: {
              prompt:
                'आप एप्लिकेशन सपोर्ट के इंटरव्यू में हैं। अपने किसी असली प्रोजेक्ट या अभ्यास का उदाहरण दें। बताइए कि आपको कैसी समस्या सुलझाना अच्छा लगता है और यह काम क्यों पसंद है।',
              outline: 'अभी क्या सीख रहे हैं → उदाहरण → काम से संबंध',
              model:
                'अभी मेरा ध्यान एप्लिकेशन सपोर्ट सीखने पर है। मुझे यह पता लगाना अच्छा लगता है कि कल तक चल रहा ऐप आज क्यों नहीं खुल रहा। एक प्रैक्टिस लैब में ऐप शुरू नहीं हो रहा था। मैंने लॉग देखे तो पता चला कि कॉन्फ़िगरेशन फ़ाइल का पाथ ग़लत था। पाथ ठीक करके मैंने ऐप दोबारा चलाया और जाँच की कि समस्या दूर हो गई है। फिर सारे चरण लिख लिए। इस काम में तकनीकी समस्या समझने और लोगों को आसान भाषा में उसका हल बताने का मौका मिलता है।',
              phrase: 'अभी मेरा ध्यान… पर है। / हाल का एक उदाहरण है…',
              checks: [
                'एक वाक्य में अपना ध्यान किस पर है, बताया।',
                'सच्चा उदाहरण दिया और अभ्यास को अभ्यास ही बताया।',
                'अपने अनुभव को काम से जोड़ा।',
              ],
              retry: 'टूल की लंबी सूची हटाएँ। जो काम आपने खुद किया, उसे धीरे और साफ़ बोलें।',
            },
          },
        ),
        lesson(
          'interview-story',
          'Tell a troubleshooting story',
          'समस्या सुलझाने का अनुभव बताएँ · Explain your contribution.',
          {
            seconds: 60,
            en: {
              prompt:
                '“Tell me about a time you solved a problem.” Choose a real example. Describe your responsibility, two actions and how you checked the result. The sample uses a lab, not a customer incident.',
              outline: 'Situation → Task → Action → Result',
              model:
                'During a lab exercise, one test account couldn’t open a shared folder. My task was to restore access without giving the account broader permissions. First, I tried the same folder with another test account to check whether the folder itself was available. Then I compared the accounts and found that the first one was missing the required group membership. I added it to the approved group and signed in again. The account could now open the intended folder, and a separate restricted folder was still blocked. That second check mattered because it showed that the fix stayed within scope.',
              phrase: 'My task was… / I verified the result by…',
              checks: [
                'I separated the problem from my responsibility.',
                'I named two actions in order.',
                'I described an observable result and how I checked it.',
              ],
              retry: 'Keep the setup to two sentences. Use “first”, “then” and “I verified” to guide the listener.',
            },
            hi: {
              prompt:
                '“किसी ऐसी समस्या के बारे में बताइए जिसे आपने हल किया।” अपना सच्चा उदाहरण चुनें। अपनी ज़िम्मेदारी, दो कदम और नतीजा जाँचने का तरीका बताएँ। नमूना एक लैब का है।',
              outline: 'स्थिति → ज़िम्मेदारी → कार्रवाई → नतीजा',
              model:
                'एक लैब में एक टेस्ट अकाउंट से साझा फ़ोल्डर नहीं खुल रहा था। मेरी ज़िम्मेदारी थी कि उसे सिर्फ़ ज़रूरी एक्सेस मिले। पहले मैंने दूसरे टेस्ट अकाउंट से वही फ़ोल्डर खोलकर देखा। उससे फ़ोल्डर खुल गया। फिर मैंने दोनों अकाउंट की तुलना की। पहला अकाउंट उस ग्रुप में नहीं था जिसे फ़ोल्डर खोलने की अनुमति थी। मैंने उसे तय ग्रुप में जोड़ा और दोबारा लॉग इन किया। अब वह फ़ोल्डर खुल रहा था। मैंने एक दूसरा फ़ोल्डर भी जाँचा जिसकी अनुमति नहीं थी। वह अब भी बंद था। इससे पक्का हुआ कि ज़रूरत से ज़्यादा एक्सेस नहीं मिला।',
              phrase: 'मेरी ज़िम्मेदारी थी… / नतीजा जाँचने के लिए मैंने…',
              checks: [
                'समस्या और अपनी ज़िम्मेदारी अलग-अलग बताई।',
                'दो कदम सही क्रम में बताए।',
                'नतीजा और उसे जाँचने का तरीका बताया।',
              ],
              retry: 'शुरुआत दो वाक्यों में करें। “पहले”, “फिर” और “जाँचने के लिए” से क्रम साफ़ रखें।',
            },
          },
        ),
        lesson('handover', 'Hand over an unresolved ticket', 'अधूरा टिकट अगली शिफ्ट को सौंपें', {
          seconds: 45,
          en: {
            prompt:
              'Your shift ends at six. Three checkout lanes lose Wi-Fi every ten minutes. A wired lane works. Logs went to Network at 5:40. Ask the next shift to own the six-thirty update.',
            outline: 'Impact → Workaround → Owner → Deadline',
            model:
              'Three checkout lanes are losing Wi-Fi every ten minutes. The store is using the wired lane for now. Network has had the logs since five forty. Could you take over ticket forty-two and update the store by six thirty, even if the cause is still unclear?',
            phrase: 'Could you take over… and confirm by…?',
            checks: [
              'I grouped the problem and workaround separately.',
              'I named the team with the logs.',
              'I asked for an owner and a specific update time.',
            ],
            retry: 'The next shift only has twenty seconds. Lead with the handover request, then give the workaround.',
          },
          hi: {
            prompt:
              'आपकी शिफ्ट छह बजे खत्म होगी। तीन काउंटर पर हर दस मिनट में वाई-फ़ाई कटता है। केबल वाला काउंटर चल रहा है। नेटवर्क टीम को 5:40 पर लॉग मिले। अगली शिफ्ट से 6:30 का अपडेट लेने को कहें।',
            outline: 'असर → अस्थायी उपाय → ज़िम्मेदारी → समय',
            model:
              'तीन काउंटर पर हर दस मिनट में वाई-फ़ाई कट रहा है। अभी स्टोर केबल वाले काउंटर से काम चला रहा है। नेटवर्क टीम को पाँच चालीस पर लॉग मिल गए थे। क्या आप टिकट बयालीस संभालकर साढ़े छह बजे तक स्टोर को अपडेट दे सकते हैं, भले ही वजह तब तक पता न चले?',
            phrase: 'क्या आप यह काम संभालकर…?',
            checks: ['मैंने दिक्कत और अस्थायी उपाय अलग बताए।', 'मैंने बताया कि लॉग किसके पास हैं।', 'मैंने ज़िम्मेदारी और समय साफ़ किए।'],
            retry: 'अब सिर्फ़ बीस सेकंड हैं। पहले ज़िम्मेदारी लेने को कहें और फिर अस्थायी उपाय बताएँ।',
          },
        }),
        lesson('scope-tradeoff', 'Negotiate a realistic deadline', 'समय और काम पर सहमति बनाएँ', {
          seconds: 45,
          en: {
            prompt:
              'Your manager wants a verified list of 80 laptops by 4 pm. You can verify 50 today or all 80 by noon tomorrow. Ask which deadline matters and close with a decision.',
            outline: 'Acknowledge → Options → Recommendation → Confirm',
            model:
              'I understand the audit starts today. By four I can verify fifty laptops, or I can deliver all eighty by noon tomorrow. I suggest sending the fifty priority records today and the remaining thirty tomorrow. Would that meet the auditor’s needs?',
            phrase: 'I can deliver X by Y, or…',
            checks: [
              'I paused between the two options.',
              'I kept verified and pending counts distinct.',
              'I asked for a decision.',
            ],
            retry:
              'The auditor needs a full list today but accepts pending flags. Explain what can be labelled safely.',
          },
          hi: {
            prompt:
              'मैनेजर को चार बजे तक 80 लैपटॉप की जाँची हुई सूची चाहिए। आज 50 की जाँच हो सकती है या कल दोपहर तक सभी 80 की। तय करें कि किस समय तक क्या चाहिए।',
            outline: 'ज़रूरत → विकल्प → सुझाव → सहमति',
            model:
              'मुझे पता है कि ऑडिट आज शुरू हो रहा है। चार बजे तक पचास लैपटॉप जाँच सकता हूँ या कल दोपहर तक पूरे अस्सी। मेरा सुझाव है कि आज ज़रूरी पचास की सूची भेजें और कल बाकी तीस की। क्या इससे ऑडिटर का काम चल जाएगा?',
            phrase: 'मैं इतने समय में इतना काम कर सकता हूँ…',
            checks: ['मैं दोनों विकल्पों के बीच रुका।', 'मैंने जाँचे हुए और बाकी लैपटॉप अलग गिने।', 'मैंने सहमति माँगी।'],
            retry: 'ऑडिटर को आज पूरी सूची चाहिए और बाकी पर “जाँच बाकी” लिख सकते हैं। नई योजना समझाएँ।',
          },
        }),
        lesson(
          'interview-unknown',
          'Answer a technical question you cannot yet solve',
          'इंटरव्यू में अधूरी जानकारी के साथ जवाब दें',
          {
            seconds: 60,
            en: {
              prompt:
                'An interviewer asks why a remote user can reach a server by IP but not by name. You have no logs. Explain a hypothesis, a safe check and the evidence you would bring to a senior engineer.',
              outline: 'Observation → Hypothesis → Test → Escalation',
              model:
                'The server responds by address, so I’d first check name resolution. I don’t have enough evidence to say the DNS server is down. I’d confirm the spelling, look up the full hostname and compare the result with a working device. If they differ, I’d share both results and the time of the failure with the network engineer.',
              phrase: 'I’d test that assumption by…',
              checks: [
                'I stated what I actually knew.',
                'I explained a low-risk comparison.',
                'I named evidence for escalation.',
              ],
              retry:
                'Both lookups now return the expected address. Withdraw the first hypothesis and ask for the exact application error.',
            },
            hi: {
              prompt:
                'इंटरव्यू में पूछा गया कि रिमोट यूज़र सर्वर तक आईपी से पहुँचता है लेकिन नाम से नहीं। लॉग नहीं हैं। एक संभावना, सुरक्षित जाँच और सीनियर को देने वाले सबूत बताएँ।',
              outline: 'तथ्य → संभावना → जाँच → मदद',
              model:
                'आईपी से सर्वर जवाब दे रहा है। पहले मैं जाँचूँगा कि नाम से सही आईपी मिल रहा है या नहीं। अभी डीएनएस सर्वर बंद होने का सबूत नहीं है। मैं नाम की स्पेलिंग देखकर पूरे नाम का आईपी जाँचूँगा और उसे एक चालू डिवाइस के नतीजे से मिलाऊँगा। फ़र्क हुआ तो दोनों नतीजे और दिक्कत का समय नेटवर्क इंजीनियर को दूँगा।',
              phrase: 'इसे परखने के लिए मैं…',
              checks: [
                'मैंने सिर्फ़ पक्की जानकारी को तथ्य कहा।',
                'मैंने बिना बदलाव किए तुलना बताई।',
                'मैंने बताया कि सीनियर को क्या दूँगा।',
              ],
              retry: 'दोनों जगह सही आईपी मिला। पहली धारणा बदलें और ऐप में दिखने वाला पूरा एरर पूछें।',
            },
          },
        ),
      ],
    },
  ],
}
