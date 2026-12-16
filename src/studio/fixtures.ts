export const enc = (s: string): Uint8Array => new TextEncoder().encode(s)

export const PROSE_1 = 'བཀྲ་ཤིས་བདེ་ལེགས།  །ཁྱེད་ཀྱི་མིང་ལ་ཅི་ཟེར།'
export const PROSE_2 = 'ང་ཚོ་བོད་པ་ཡིན།'
export const VERSE_LINE_1 = 'ཨོཾ་མ་ཎི་པདྨེ་ཧཱུྃ།'
export const VERSE_LINE_2 = 'སངས་རྒྱས་ཆོས་དང་ཚོགས་ཀྱི་མཆོག།'
export const VERSE = `${VERSE_LINE_1}\n${VERSE_LINE_2}`
