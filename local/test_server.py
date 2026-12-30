import unittest
import server


class TimedInput(unittest.TestCase):
    def test_mixed_language(self):
        rows, lang, _ = server.transcript(b'', 'auto', '0 Hello\n4.5 వెంటనే మూడు లక్షలు పంపండి')
        self.assertEqual(rows[1], {'t': 4.5, 'text': 'వెంటనే మూడు లక్షలు పంపండి'})
        self.assertEqual(lang, 'auto')

    def test_invalid_time(self):
        for value in ['nan hello', 'inf hello', '-1 hello', '2 hello\n1 hi', '5']:
            with self.subTest(value=value), self.assertRaises(ValueError):
                server.transcript(b'', 'en', value)
