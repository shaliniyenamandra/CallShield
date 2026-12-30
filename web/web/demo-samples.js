const demoSamples = [
  {
    "id": "scam",
    "title": "Synthetic scam call",
    "kind": "Synthetic audio · aligned transcript",
    "lang": "en",
    "src": "demo-scam.wav",
    "rows": [
      {
        "t": 3.465,
        "text": "Hello. I am calling from the police department."
      },
      {
        "t": 6.355,
        "text": "There is a warrant in your name."
      },
      {
        "t": 8.39,
        "text": "Stay on the line."
      },
      {
        "t": 10.56,
        "text": "You are under arrest."
      },
      {
        "t": 13.26,
        "text": "Transfer money immediately."
      }
    ],
    "expected": 3,
    "duration": 13.91
  },
  {
    "id": "legitimate",
    "title": "Synthetic legitimate call",
    "kind": "Synthetic audio · aligned transcript",
    "lang": "en",
    "src": "demo-legitimate.wav",
    "rows": [
      {
        "t": 3.77,
        "text": "Hello. This is a reminder about your appointment tomorrow."
      },
      {
        "t": 7.32,
        "text": "Please arrive ten minutes before your appointment."
      },
      {
        "t": 11.045,
        "text": "You can reschedule using the official website."
      },
      {
        "t": 14.32,
        "text": "Never share your OTP. Thank you."
      }
    ],
    "expected": 0,
    "duration": 14.97
  }
];
