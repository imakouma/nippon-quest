import shakaiSkills from '../../../content/shakai-skills.json';
import rikaSkills from '../../../content/rika-skills.json';
import mathSkills from '../../../content/math-skills.json';
import kokugoSkills from '../../../content/kokugo-skills.json';
import eigoSkills from '../../../content/eigo-skills.json';
import seikatsuSkills from '../../../content/seikatsu-skills.json';

export const subjectSkillRows = [
  ['shakai', shakaiSkills],
  ['rika', rikaSkills],
  ['sansu', mathSkills],
  ['kokugo', kokugoSkills],
  ['eigo', eigoSkills],
  ['seikatsu', seikatsuSkills],
] as const;
