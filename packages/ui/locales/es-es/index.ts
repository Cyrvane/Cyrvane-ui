import { CYR_TEXTS_ES, type CyrTexts } from '@cyrvane/ui';

/**
 * Spanish from Spain: the library's neutral Spanish with the words used in Spain.
 * `inject(CyrI18n).use(CYR_TEXTS_ES_ES, 'es-ES')`.
 */
export const CYR_TEXTS_ES_ES: CyrTexts = {
  ...CYR_TEXTS_ES,
  video: {
    ...CYR_TEXTS_ES.video,
    seek: 'Posición del vídeo',
    view360: 'Vídeo 360°. Arrastre o use las flechas para mirar alrededor; más y menos acercan y alejan, y 0 vuelve al centro.',
    error: 'No se ha podido cargar el vídeo',
  },
  password: {
    ...CYR_TEXTS_ES.password,
    prompt: 'Introduzca una contraseña',
  },
  fileUpload: {
    ...CYR_TEXTS_ES.fileUpload,
    invalidLimitSummary: 'Se ha superado el número máximo de archivos,',
  },
  spreadsheet: {
    ...CYR_TEXTS_ES.spreadsheet,
    description: 'Hoja de cálculo. Las flechas mueven, Intro o F2 editan y al escribir se reemplaza la celda.',
    invalidNumber: 'Introduzca un número.',
    invalidInteger: 'Introduzca un número entero.',
    invalidDate: 'Introduzca una fecha.',
    invalidRange: 'Introduzca un valor entre {0} y {1}.',
  },
  validation: {
    ...CYR_TEXTS_ES.validation,
    email: 'El correo electrónico no es válido.',
  },
};
