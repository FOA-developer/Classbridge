import type { LessonContent } from "@/lib/lesson";

/**
 * Pre-written sample lessons so the demo works without an AI key and offline.
 * Native-language versions are first drafts and MUST be reviewed by native-speaker
 * educators before release (they're stored as review_status = 'unreviewed').
 * Keyed by sample_key → language code.
 */
export const SAMPLE_LESSONS: Record<string, Record<string, LessonContent>> = {
  fractions: {
    en: {
      title: "Fractions: parts of a whole",
      intro: "A fraction shows part of something that has been shared into equal parts.",
      sections: [
        {
          heading: "Equal parts",
          body: "When we cut an orange into 4 equal pieces, each piece is one quarter. We write it as 1/4.",
          example: "Mama cuts a loaf of bread into 4 equal slices. You eat 1 slice. You ate 1/4 of the bread.",
        },
        {
          heading: "Top and bottom numbers",
          body: "The bottom number (the denominator) tells us how many equal parts there are. The top number (the numerator) tells us how many parts we are talking about.",
          example: "In 3/4, there are 4 equal parts and we take 3.",
        },
        {
          heading: "Comparing fractions",
          body: "If the bottom numbers are the same, the fraction with the bigger top number is bigger.",
          example: "2/5 is bigger than 1/5.",
        },
      ],
      summary: "A fraction is part of a whole. Bottom number: how many equal parts. Top number: how many parts we take.",
      quiz: [
        { question: "An orange is cut into 4 equal parts. What is one part called?", choices: ["1/2", "1/4", "1/3", "4/1"], answer: 1, explanation: "There are 4 equal parts and we take 1, so it is 1/4." },
        { question: "In the fraction 3/8, what is the bottom number called?", choices: ["Numerator", "Denominator", "Fraction bar", "Whole"], answer: 1, explanation: "The bottom number is the denominator." },
        { question: "Which fraction is bigger?", choices: ["1/5", "2/5", "They are equal", "0/5"], answer: 1, explanation: "The bottom numbers are the same, and 2 is bigger than 1." },
        { question: "A pizza has 6 equal slices. Ada eats 2. What fraction did she eat?", choices: ["2/6", "6/2", "2/4", "4/6"], answer: 0, explanation: "She ate 2 out of 6 slices: 2/6." },
        { question: "Half of something is written as:", choices: ["1/2", "2/1", "1/4", "2/2"], answer: 0, explanation: "Half is 1 part out of 2: 1/2." },
      ],
    },
    ha: {
      title: "Fractions: sassan abu guda",
      intro: "Fraction yana nuna wani sashe na abin da aka raba zuwa sassa daidai-daidai.",
      sections: [
        { heading: "Sassa daidai-daidai", body: "Idan muka yanka lemu zuwa guda 4 daidai, kowane guda kashi ɗaya cikin huɗu ne. Muna rubuta shi 1/4.", example: "Mama ta yanka burodi zuwa yanka 4 daidai. Ka ci yanka 1. Ka ci 1/4 na burodin." },
        { heading: "Lamba ta sama da ta ƙasa", body: "Lambar ƙasa (denominator) tana nuna sassa nawa ne daidai. Lambar sama (numerator) tana nuna sassa nawa muke magana a kai.", example: "A cikin 3/4, akwai sassa 4 daidai, kuma mun ɗauki 3." },
        { heading: "Kwatanta fractions", body: "Idan lambobin ƙasa iri ɗaya ne, wanda lambarsa ta sama ta fi girma shi ne ya fi girma.", example: "2/5 ya fi 1/5 girma." },
      ],
      summary: "Fraction sashe ne na abu guda. Lambar ƙasa: sassa nawa gaba ɗaya. Lambar sama: sassa nawa muka ɗauka.",
      quiz: [
        { question: "An yanka lemu zuwa sassa 4 daidai. Me ake kiran sashe ɗaya?", choices: ["1/2", "1/4", "1/3", "4/1"], answer: 1, explanation: "Sassa 4 daidai, mun ɗauki 1, don haka 1/4." },
        { question: "A cikin 3/8, me ake kiran lambar ƙasa?", choices: ["Numerator", "Denominator", "Layin fraction", "Cikakke"], answer: 1, explanation: "Lambar ƙasa ita ce denominator." },
        { question: "Wanne ya fi girma?", choices: ["1/5", "2/5", "Daidai suke", "0/5"], answer: 1, explanation: "Lambobin ƙasa iri ɗaya ne, 2 ya fi 1." },
        { question: "Pizza tana da yanka 6 daidai. Ada ta ci 2. Wane fraction ta ci?", choices: ["2/6", "6/2", "2/4", "4/6"], answer: 0, explanation: "Ta ci 2 daga cikin 6: 2/6." },
        { question: "Rabi ana rubuta shi kamar:", choices: ["1/2", "2/1", "1/4", "2/2"], answer: 0, explanation: "Rabi shi ne sashe 1 daga cikin 2: 1/2." },
      ],
    },
    yo: {
      title: "Ida (Fractions): apá kan nínú odidi",
      intro: "Ida fi apá kan hàn nínú nǹkan tí a pín sí apá tí ó dọ́gba.",
      sections: [
        { heading: "Àwọn apá tí ó dọ́gba", body: "Tí a bá gé ọsàn sí apá mẹ́rin tí ó dọ́gba, apá kọ̀ọ̀kan jẹ́ ìdámẹ́rin. A kọ ọ́ báyìí: 1/4.", example: "Màmá gé búrẹ́dì sí ègé mẹ́rin tí ó dọ́gba. O jẹ ègé kan. O jẹ 1/4 búrẹ́dì náà." },
        { heading: "Nọ́ńbà òkè àti ìsàlẹ̀", body: "Nọ́ńbà ìsàlẹ̀ (denominator) sọ iye apá tí ó dọ́gba tí ó wà. Nọ́ńbà òkè (numerator) sọ iye apá tí a ń sọ̀rọ̀ nípa rẹ̀.", example: "Nínú 3/4, apá mẹ́rin ló wà, a sì mú mẹ́ta." },
        { heading: "Ìfiwéra ida", body: "Tí nọ́ńbà ìsàlẹ̀ bá jọra, èyí tí nọ́ńbà òkè rẹ̀ tóbi jù ló tóbi jù.", example: "2/5 tóbi ju 1/5 lọ." },
      ],
      summary: "Ida jẹ́ apá kan nínú odidi. Ìsàlẹ̀: iye apá lápapọ̀. Òkè: iye apá tí a mú.",
      quiz: [
        { question: "A gé ọsàn sí apá mẹ́rin tí ó dọ́gba. Kí ni a ń pe apá kan?", choices: ["1/2", "1/4", "1/3", "4/1"], answer: 1, explanation: "Apá mẹ́rin ló wà, a mú ọ̀kan: 1/4." },
        { question: "Nínú 3/8, kí ni a ń pe nọ́ńbà ìsàlẹ̀?", choices: ["Numerator", "Denominator", "Ìlà ida", "Odidi"], answer: 1, explanation: "Nọ́ńbà ìsàlẹ̀ ni denominator." },
        { question: "Èwo ló tóbi jù?", choices: ["1/5", "2/5", "Wọ́n dọ́gba", "0/5"], answer: 1, explanation: "Ìsàlẹ̀ jọra, 2 sì tóbi ju 1 lọ." },
        { question: "Pizza ní ègé mẹ́fà tí ó dọ́gba. Ada jẹ méjì. Ida wo ló jẹ?", choices: ["2/6", "6/2", "2/4", "4/6"], answer: 0, explanation: "Ó jẹ 2 nínú 6: 2/6." },
        { question: "Ààbọ̀ la máa ń kọ báyìí:", choices: ["1/2", "2/1", "1/4", "2/2"], answer: 0, explanation: "Ààbọ̀ jẹ́ apá 1 nínú 2: 1/2." },
      ],
    },
    ig: {
      title: "Fractions: akụkụ nke ihe zuru oke",
      intro: "Fraction na-egosi akụkụ nke ihe e kewara n'akụkụ ndị hà nhata.",
      sections: [
        { heading: "Akụkụ hà nhata", body: "Ọ bụrụ na anyị kewaa oroma n'akụkụ anọ hà nhata, akụkụ ọ bụla bụ otu ụzọ n'ụzọ anọ. Anyị na-ede ya 1/4.", example: "Mama bebiri achịcha n'iberibe anọ hà nhata. Ị riri otu. Ị riri 1/4 nke achịcha ahụ." },
        { heading: "Nọmba elu na nke ala", body: "Nọmba dị n'ala (denominator) na-agwa anyị ole akụkụ hà nhata dị. Nọmba dị n'elu (numerator) na-agwa anyị ole akụkụ anyị na-ekwu maka ya.", example: "Na 3/4, akụkụ anọ dị, anyị were atọ." },
        { heading: "Iji fractions atụnyere", body: "Ọ bụrụ na nọmba ala yiri, nke nwere nọmba elu ka ukwuu ka ukwuu.", example: "2/5 karịrị 1/5." },
      ],
      summary: "Fraction bụ akụkụ nke ihe zuru oke. Ala: ole akụkụ niile. Elu: ole akụkụ anyị were.",
      quiz: [
        { question: "E kewara oroma n'akụkụ anọ hà nhata. Gịnị ka a na-akpọ otu akụkụ?", choices: ["1/2", "1/4", "1/3", "4/1"], answer: 1, explanation: "Akụkụ anọ dị, anyị were otu: 1/4." },
        { question: "Na 3/8, gịnị ka a na-akpọ nọmba ala?", choices: ["Numerator", "Denominator", "Ahịrị fraction", "Ihe zuru oke"], answer: 1, explanation: "Nọmba ala bụ denominator." },
        { question: "Kedu nke ka ukwuu?", choices: ["1/5", "2/5", "Ha hà nhata", "0/5"], answer: 1, explanation: "Nọmba ala yiri, 2 karịrị 1." },
        { question: "Pizza nwere iberibe isii hà nhata. Ada riri abụọ. Kedu fraction o riri?", choices: ["2/6", "6/2", "2/4", "4/6"], answer: 0, explanation: "O riri 2 n'ime 6: 2/6." },
        { question: "A na-ede ọkara dị ka:", choices: ["1/2", "2/1", "1/4", "2/2"], answer: 0, explanation: "Ọkara bụ akụkụ 1 n'ime 2: 1/2." },
      ],
    },
    ss: {
      title: "Tingcenye (Fractions): tincenye tentfo lesiphelele",
      intro: "Lingcenye likhombisa incenye yentfo leyehlukaniswe yaba tincenye letilinganako.",
      sections: [
        { heading: "Tincenye letilinganako", body: "Nasisika lilamula sibe tincenye letine letilinganako, incenye ngayinye yingcenye yinye kuletine. Siyibhala ngekutsi 1/4.", example: "Make usika sinkhwa sibe tincetu letine letilinganako. Udla lucetu lunye. Udle 1/4 wesinkhwa." },
        { heading: "Inombolo yetulu neyaphansi", body: "Inombolo yaphansi (denominator) isitjela kutsi tincenye letilinganako tingaki. Inombolo yetulu (numerator) isitjela kutsi tincenye letingaki lesikhuluma ngato.", example: "Ku-3/4, kunetincenye letine, sitsatsa letintsatfu." },
        { heading: "Kucatsanisa tingcenye", body: "Nangabe tinombolo taphansi tiyafana, lenenombolo yetulu lenkhulu ngiyo lenkhulu.", example: "2/5 likhulu kuna-1/5." },
      ],
      summary: "Lingcenye yincenye yentfo lesiphelele. Phansi: tincenye tonkhe. Etulu: tincenye lesititsetsile.",
      quiz: [
        { question: "Lilamula lisikwe laba tincenye letine letilinganako. Incenye yinye ibitwa ngekutsi yini?", choices: ["1/2", "1/4", "1/3", "4/1"], answer: 1, explanation: "Tincenye letine, sitsatsa yinye: 1/4." },
        { question: "Ku-3/8, inombolo yaphansi ibitwa ngekutsi yini?", choices: ["Numerator", "Denominator", "Umugca welingcenye", "Lesiphelele"], answer: 1, explanation: "Inombolo yaphansi yi-denominator." },
        { question: "Ngumuphi lomkhulu?", choices: ["1/5", "2/5", "Ayalingana", "0/5"], answer: 1, explanation: "Taphansi tiyafana, 2 ukhulu kuna-1." },
        { question: "I-pizza inetincetu letisitfupha letilinganako. Ada udla letimbili. Udle lingcenye liphi?", choices: ["2/6", "6/2", "2/4", "4/6"], answer: 0, explanation: "Udle 2 kuletisitfupha: 2/6." },
        { question: "Ingcenye yinye kulokubili ibhalwa ngekutsi:", choices: ["1/2", "2/1", "1/4", "2/2"], answer: 0, explanation: "Yi-1 kulokubili: 1/2." },
      ],
    },
  },
  nouns: {
    en: {
      title: "Nouns: naming words",
      intro: "A noun is a word that names a person, place, animal or thing.",
      sections: [
        { heading: "Naming people and animals", body: "Mother, teacher, Tunde, goat and dog are all nouns because they name people and animals.", example: "The goat is eating grass." },
        { heading: "Naming places and things", body: "Market, school, Lagos, chair and book are nouns because they name places and things.", example: "We bought yams at the market." },
        { heading: "Proper and common nouns", body: "Proper nouns name a special person or place and begin with a capital letter, like Amina or Kano. Common nouns are general names, like girl or city.", example: "Amina (proper noun) is a girl (common noun)." },
      ],
      summary: "Nouns name people, places, animals and things. Proper nouns start with a capital letter.",
      quiz: [
        { question: "Which word is a noun?", choices: ["run", "table", "quickly", "happy"], answer: 1, explanation: "A table is a thing, so 'table' is a noun." },
        { question: "Which is a proper noun?", choices: ["city", "boy", "Abuja", "river"], answer: 2, explanation: "Abuja is the name of a special place, so it is a proper noun." },
        { question: "Find the noun: 'The cat sleeps.'", choices: ["The", "cat", "sleeps", "none"], answer: 1, explanation: "'Cat' names an animal." },
        { question: "A noun names a person, place, animal or ___.", choices: ["thing", "action", "colour", "sound"], answer: 0, explanation: "Nouns name people, places, animals and things." },
        { question: "Which word should start with a capital letter?", choices: ["school", "nigeria", "book", "mango"], answer: 1, explanation: "Nigeria is the name of a country, a proper noun." },
      ],
    },
  },
};
