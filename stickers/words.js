'use strict';
const words={
 brand:['Организованная\nКультурность','Organized\nCulture'],name:['Реплика','Replika'],studio:['Студия стикеров','Sticker studio'],packs:['Мои наборы','My packs'],undo:['Отменить','Undo'],redo:['Повторить','Redo'],view:['Предпросмотр','Preview'],backdrop:['Сменить фон просмотра','Switch preview background'],help:['Как пользоваться','How to use'],art:['Редактор. Двигайте фото или текст пальцем или стрелками.','Move photo or text by dragging or using the arrow keys.'],
 examples:['Персонажи','Characters'],empty:['Только текст','Text only'],photo:['Фото','Photo'],cut:['Вырезать','Cut out'],text:['Текст','Text'],style:['Стиль','Style'],upload:['Загрузить фото','Choose a photo'],mirror:['Отразить','Flip'],center:['По центру','Center'],phint:['Перетаскивайте фото и подпись. Двумя пальцами можно менять масштаб и угол.','Drag the photo and caption. Pinch or twist to zoom and rotate.'],
 auto:['Убрать ровный фон','Remove uniform background'],circle:['Круг','Circle'],uncut:['Вернуть фон','Restore all'],move:['Двигать','Move'],wand:['По цвету','Color'],erase:['Ластик','Erase'],restore:['Вернуть','Restore'],moveHint:['Автоматическая вырезка лучше всего работает на однотонном фоне.','Automatic cutout works best on plain backgrounds.'],wandHint:['Коснитесь фона. Исчезнет область похожего цвета до ближайшего края объекта.','Tap a background area to erase connected pixels of a similar color.'],eraseHint:['Проведите по лишним участкам. Для точности увеличьте фото.','Brush over the parts to remove. Zoom in for precision.'],restoreHint:['Проведите по фото там, где хотите вернуть детали.','Brush over missing details to restore them.'],
 caption:['Ваша реплика','Your line'],clear:['Убрать подпись','Remove caption'],thint:['Перетащите подпись на стикере. Для переноса строки нажмите Enter.','Drag the caption on the sticker. Press Enter for a line break.'],effect:['Обработка','Effects'],outline:['Обводка','Outline'],emoji:['Эмодзи для Telegram','Telegram emoji'],add:['В набор','Add to pack'],finish:['Готово','Export'],close:['Закрыть','Close'],local:['Фото обрабатываются на устройстве.','Photos are edited on this device.'],
 zoom:['Масштаб','Scale'],angle:['Поворот','Rotation'],size:['Кегль','Text size'],tilt:['Наклон','Tilt'],width:['Толщина','Width'],shadow:['Тень','Shadow'],tolerance:['Допуск цвета','Tolerance'],radius:['Кисть','Brush'],none:['Оригинал','Original'],mono:['Ч/б','B&W'],poster:['Афиша','Poster'],sepia:['Архив','Archive'],cream:['Светлая','Ivory'],black:['Чёрная','Black'],red:['Терракота','Terracotta'],bare:['Без подложки','No label'],
 blank:['Добавьте фото или напишите реплику','Add a photo or a line first'],need:['Сначала выберите фото или персонажа','Choose a character or photo first'],badfile:['Фото не открылось. Попробуйте JPG, PNG или WebP до 25 МБ.','Could not open photo. Try JPG, PNG or WebP under 25 MB.'],hard:['Попробуйте инструмент «По цвету» или ластик','Try the color tool or the eraser'],saved:['Добавлено в набор','Added to pack'],duplicate:['Уже есть в этом наборе','Already in this pack'],share:['Поделиться','Share'],save:['Сохранить','Save'],install:['На iPhone откройте ссылку в Safari. В меню «Поделиться» выберите «На экран Домой» и включите «Открывать как веб-приложение».','On iPhone, open the link in Safari. Tap Share, Add to Home Screen, then Open as Web App.'],info:['Выберите персонажа или загрузите фото. Вырежьте фон, добавьте текст и нажмите «Готово». «В набор» сохраняет копию на устройстве.','Pick a character or photo, cut it out, add text and tap Export. Add to pack saves a copy on this device.'],
 privacy:['Наборы хранятся в этом приложении на устройстве. Перед очисткой данных скачайте их. В бот отправляется только выбранный результат по вашей команде.','Packs stay in this app on your device. Download them before clearing app data. Only the result you choose is sent to the bot when you request it.'],
 first:['Мои реплики','My lines'],newpack:['Новый набор','New pack'],title:['Название набора','Pack name'],create:['Создать','Create'],remove:['Удалить','Delete'],deletePack:['Удалить набор с устройства?','Delete pack from this device?'],deleteOne:['Удалить стикер с устройства?','Delete sticker from this device?'],cancel:['Отмена','Cancel'],nopack:['Откройте редактор и нажмите «В набор», чтобы добавить первый стикер.','Tap Add to pack in the editor to save your first sticker.'],back:['К редактору','Back to editor'],edit:['Открыть как фото','Use as photo'],zip:['Скачать ZIP','Download ZIP'],storeFail:['Память недоступна. Скачайте результат файлом.','Storage unavailable. Please download your work.'],full:['В наборе уже 20 стикеров. Создайте новый.','This pack already has 20 stickers. Create another one.'],download:['Нажмите на изображение и удерживайте, чтобы сохранить его в Фото.','Touch and hold the image to save it to Photos.'],limit:['Изображение слишком большое. Уменьшите масштаб.','Image too large. Zoom out and try again.'],
 tg:['Создать набор в Telegram','Create Telegram pack'],send:['В чат с ботом','Send to bot chat'],sent:['Стикер отправлен в чат с ботом','Sticker sent to bot chat'],publish:['Набор станет доступен по ссылке в Telegram. Продолжить?','Anyone with the Telegram link will be able to access this pack. Continue?'],open:['Открыть набор','Open pack'],failed:['Не получилось. Сохраните файл или откройте редактор заново.','Something went wrong. Download the file or reopen the editor.'],manual:['В Telegram отправьте файл без сжатия боту','In Telegram, send the file without compression to'],manual2:['после команды /newpack.','after /newpack.'],rename:['Переименовать','Rename'],tooMany:['Дайте набору другое имя','Choose a different name'],work:['Обработка…','Working…'],noTel:['Не удалось открыть Telegram. Сохраните стикер файлом.','Could not open Telegram. Save your sticker as a file.'],history:['Скачать набор','Download pack']
};
const lines=[['Ну, допустим','Fair enough'],['Я в антракте','Intermission'],['Я на месте','I’m here'],['Вижу драму','Drama ahead'],['Браво!','Bravo!'],['Вам цветы','For you']];
const faces=[['Кот','Cat'],['Бюст','Bust'],['Голубь','Pigeon'],['Бинокль','Opera glasses'],['Аплодисменты','Applause'],['Заяц','Hare']];
const glyphs={
 help:'<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 4.5 2.6Q12 12.3 12 14m0 3h.01"/>',
 layers:'<path d="m2 7 10-5 10 5-10 5zM2 12l10 5 10-5m-20 5 10 5 10-5"/>',
 undo:'<path d="M3 10h11a6 6 0 0 1 0 12h-2M9 4l-6 6 6 6" transform="translate(0 -1)"/>',
 redo:'<path d="M21 10H10a6 6 0 0 0 0 12h2M15 4l6 6-6 6" transform="translate(0 -1)"/>',
 view:'<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/>',
 contrast:'<circle cx="12" cy="12" r="9"/><path fill="currentColor" d="M12 3a9 9 0 0 1 0 18Z"/>',
 image:'<rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="9" cy="9" r="2"/><path d="m4 18 5-5 4 4 3-3 5 5"/>',
 photo:'<path d="M4 6h4l2-3h4l2 3h4a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Z"/><circle cx="12" cy="13" r="4"/>',
 cut:'<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M8 8l12 12M8 16 20 4"/>',
 text:'<path d="M4 8V4h16v4m-8-4v16m-4 0h8"/>',
 style:'<path d="m10 3 2.3 6.7L19 12l-6.7 2.3L10 21l-2.3-6.7L1 12l6.7-2.3zM19 2v6m-3-3h6m-2 12v4m-2-2h4"/>',
 mirror:'<path d="M12 2v20M3 18h6V6zm18 0h-6V6z"/>',
 center:'<circle cx="12" cy="12" r="7"/><path d="M12 2v4m0 12v4M2 12h4m12 0h4"/><circle cx="12" cy="12" r="1"/>',
 wand:'<path d="m4 21-2-2L14 7l3 3L5 22zM11 10l3 3M5 2v6m-3-3h6m11 10v6m-3-3h6m-3-16v4m-2-2h4"/>',
 x:'<path d="m6 6 12 12M6 18 18 6"/>',plus:'<path d="M12 4v16M4 12h16"/>',export:'<path d="M5 10v10h14V10M12 14V2M7 7l5-5 5 5"/>'
};

Object.assign(words,{
  backupZip:['Создать копию','Back up packs'],
  restoreZip:['Импорт ZIP','Import ZIP'],
  pickZip:['Выбрать ZIP','Choose ZIP'],
  readHint:['Выберите исходный ZIP «Реплики» до 11 МБ. Проверка пройдёт на устройстве. Перед сохранением вы увидите все изменения.','Choose an original Replika ZIP up to 11 MB. It will be checked on this device. Review all changes before saving.'],
  miniHint:['Если Telegram не открывает файлы, попробуйте другой клиент. Хранилище браузера может отличаться.','If Telegram blocks file access, try another client. Browser storage may be separate.'],
  reading:['Проверяем архив…','Checking archive…'],
  storing:['Готовим наборы…','Preparing packs…'],
  importName:['Импорт','Imported'],
  checkZip:['Проверка наборов','Review packs'],
  legacyHint:['В ZIP версии 1.0 нет названия. Укажите новое или выберите существующее для дополнения. Совпадения в наборе пропустим.','Version 1.0 ZIPs have no pack name. Enter a new name or choose an existing pack to add to it. Matches in that pack will be skipped.'],
  mergeHint:['К одноимённым наборам добавятся только новые стикеры. Чтобы сохранить отдельно, измените название.','Only new stickers will be added to packs with matching names. Rename a pack to keep it separate.'],
  mergePack:['Дополнить набор','Add to existing pack'],
  overPack:['Больше 20 стикеров. Задайте другое название.','More than 20 stickers. Choose another name.'],
  newSets:['Новых наборов','New packs'],
  toAdd:['К добавлению','To add'],
  skips:['Пропущено дублей','Duplicates skipped'],
  allKnown:['Всё уже есть в выбранных наборах.','These packs already contain everything.'],
  restoreNow:['Сохранить на устройстве','Save on this device'],
  restored:['Наборы сохранены','Packs saved'],
  addedCount:['Добавлено стикеров','Stickers added'],
  prepareZip:['Подготовить ZIP','Prepare ZIP'],
  backupHint:['Отметьте наборы для переноса. В один ZIP поместится до 50 наборов, 100 стикеров и 11 МБ. Исходные фото останутся на устройстве.','Select packs to transfer. Each ZIP holds up to 50 packs, 100 stickers and 11 MB. Original photos stay on this device.'],
  zipReady:['Копия готова','Backup ready'],
  privateZip:['ZIP не зашифрован и содержит готовые стикеры. Передайте его на другое устройство и выберите «Мои наборы» → «Импорт ZIP».','This ZIP contains your finished stickers and is not encrypted. Transfer it to the other device and choose My packs → Import ZIP.'],
  badZip:['Архив повреждён или имеет другой формат. Выберите исходный ZIP «Реплики».','Corrupt or invalid archive. Choose an original Replika ZIP.'],
  badImage:['Нужны статичные стикеры 512 × 512 пикселей.','Only static 512 × 512 stickers are supported.'],
  zipProfile:['Нужен оригинальный ZIP без сжатия и пароля.','Choose the original uncompressed ZIP without a password.'],
  zipVersion:['Эта версия архива не поддерживается.','Unsupported backup version.'],
  zipLimit:['Превышен лимит архива. Разделите наборы на несколько копий до 11 МБ, 50 наборов и 100 стикеров каждая.','Archive limit exceeded. Split into backups of up to 11 MB, 50 packs and 100 stickers each.'],
  badTitle:['Укажите разные названия от 1 до 50 символов.','Use distinct names of 1 to 50 characters.'],
  changed:['Наборы изменились. Откройте их заново и повторите проверку.','Packs have changed. Reopen them and review again.'],
  noSpace:['Недостаточно места. Изменения не сохранены.','Not enough space. No changes were saved.'],
  dbError:['Не удалось открыть хранилище или завершить операцию. Изменения не сохранены.','Storage unavailable or operation failed. No changes were saved.']
});
