import type { RecordData } from './tabs';

const SIGN = '\n\n- ಕುವೆಂಪು ಮಂತ್ರ ಮಾಂಗಲ್ಯ';

/** Ready messages for replying to a query. */
export function replyTemplates(
  name: string,
  venues: RecordData[],
): { title: string; text: string }[] {
  const hello = `ನಮಸ್ಕಾರ ${name},\n\n`;
  const list = venues
    .map((v) => '• ' + [v.Venue, v.Address, v['Contact Details']].filter(Boolean).join(', '))
    .join('\n');
  return [
    {
      title: 'General guidance',
      text: `${hello}ಮಂತ್ರ ಮಾಂಗಲ್ಯದ ಬಗ್ಗೆ ಆಸಕ್ತಿ ತೋರಿದ್ದಕ್ಕೆ ಧನ್ಯವಾದಗಳು. ಮದುವೆ ವಿಧಾನದ ಮಾಹಿತಿ ಇಲ್ಲಿದೆ:\nhttps://mantramangalya.in/guidance/${SIGN}`,
    },
    {
      title: 'Venue list',
      text: `${hello}ಮಂತ್ರ ಮಾಂಗಲ್ಯ ಮದುವೆ ನಡೆಸಬಹುದಾದ ಕೆಲವು ಸ್ಥಳಗಳು:\n${list}${SIGN}`,
    },
    {
      title: 'Someone to conduct',
      text: `${hello}ಮದುವೆಯ ದಿನಾಂಕ ಮತ್ತು ಸ್ಥಳವನ್ನು ತಿಳಿಸಿ. ಮದುವೆ ನಡೆಸಿಕೊಡುವವರ ಬಗ್ಗೆ ಮಾಹಿತಿ ನೀಡುತ್ತೇವೆ.${SIGN}`,
    },
    {
      title: 'Could not reach by call',
      text: `${hello}ನಿಮಗೆ ಕರೆ ಮಾಡಿದ್ದೆವು, ಆದರೆ ಸಂಪರ್ಕಿಸಲು ಆಗಲಿಲ್ಲ. ಮಾತನಾಡಲು ಅನುಕೂಲವಾದ ಸಮಯವನ್ನು ತಿಳಿಸಿ.${SIGN}`,
    },
  ];
}
