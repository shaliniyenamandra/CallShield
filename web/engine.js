const rules=[
 ['Authority claim',/cybercrime department|DCP|police|డీసీపీ|c\.?b\.?i\b|crime branch|customs|enforcement directorate|cyber cell|పోలీ|పోలిస|సీబీఐ|క్రైమ్|పోలీస్|पुलिस|सीबीआई|क्राइम/iu],
 ['Legal threat',/accuses.{0,30}cybercrime|phishing attack|a crime\b|warrant|money laundering|criminal|linked to a crime|case (?:against|registered|has)|fraud case|illegal|jail|కేసు|కేస్|వారెంట్|జైలు|నేరం|केस|वारंट|जेल|मनी लॉन्ड्रिंग|kesu|case undi/iu],
 ['Isolation',/do(n't| not) (?:tell|share|disconnect|hang)|stay on (?:the |this )?(?:line|call)|keep .{0,18}secret|confidential|ఎవరికీ|ఎవరికి|చెప్పొద్ద|చెప్పక|పెట్టక|కట్ చేయక|evarik|cheppak|కుటుంబానికి చెప్పొద్దు|किसी को मत|मत काट/iu],
 ['Arrest threat',/digital(?:ly)?[ -]?ar+est|threatens (?:immediate )?arrest|under arrest|arrest (?:you|warrant)|డిజిటల్.{0,6}అరె|డిజిటల్.{0,6}అరే|అరెస్ట్|అరెస్టు|डिजिटल अरेस्ट|गिरफ्तार/iu],
 ['Payment demand',/demand for money|\b(?:pay|send|deposit|transfer|move)\b.{0,36}(?:money|amount|funds|rupees?|₹|lakh|lakhs|rs\.?\s?\d|cash|inr)|\bpay (?:me|us) now|(?:డబ్బు|లక్ష|రూపాయ|అమౌంట్).{0,30}(?:పంపా|పంపం|పంపించ|చెల్లించ|ట్రాన్స?్?ఫర్ చేయ|సెండ్ చేయ)|(?:dabbulu|laksha).{0,18}(?:pampa|send che)|(?:पैसे|लाख|रुपये|रुपए).{0,28}(?:भेजो|भेजिए|भेज द|ट्रांसफर कर|जमा कर)/iu],
 ['OTP request',/(?:give|share|tell|read|send).{0,20}(?:otp|one.time password)|ఓటీపీ.{0,15}చెప్ప|ఓటిపి.{0,15}చెప్ప|ओटीपी बत/iu]
];
function detect(rows){
 let hits=[], seen=new Set();
 rules[6]=['Identity check',/aadhaar|ఆధార్|आधार/i];
 rules[7]=['Investigation pressure',/investigation|cooperation|जांच|इन्वेस्टिगेशन/i];
 rules[8]=['Banking questions',/open this bank account|account history|ATM card|net banking|अकाउंट कब|नेट बैंकिंग/i];
 rules[9]=['Second speaker',/second speaker takes over/i];
 for(let row of rows){
  let t=row.text.normalize().replace(/[’]/g,"'");
  if(/never (?:send|pay|share|transfer)|do not (?:pay|transfer|send|share your otp)|don't (?:pay|transfer|send|share your otp)|no such thing|డబ్బులు పంపక|చెల్లించవద్దు|పంపవద్దు|पैसे मत भेज|मत भेजना|पैसे न भेज|do not share|do not give|do not tell .{0,8}otp|no one can arrest|is a myth/iu.test(t))continue;
  rules.forEach(([name,re],i)=>{
    if(i===4 && /(?:previous|earlier|already|last week|yesterday|sent yesterday|చేసాను|చేశాను|పంపాను|నిన్న|पहले भेज|भेज दिए)/iu.test(t))return;
    if((!seen.has(i)||i===4)&&(re.test(t)||row.signal===i)){seen.add(i);hits.push({...row,name:row.signal===i?name+' · SLM':name,i})}})
 }
 const has=i=>seen.has(i), money=has(4), arrest=has(3)||(has(0)&&has(1)&&(has(2)||money||has(5)));
 let privacy=has(7)&&has(8);return {hits,money,arrest,privacy,level:arrest||money||has(5)?3:seen.size>=2||has(2)?2:seen.size?1:0}
}
