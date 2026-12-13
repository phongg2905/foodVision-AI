const STUFFED_TOFU_PHOTO = {
  src: '/recipes/dau-hu-nhoi-thit-sot-ca-chua.jpg',
  author: 'HungryHuy',
  license: 'CC BY 2.0',
  licenseUrl: 'https://creativecommons.org/licenses/by/2.0/',
  source: 'https://commons.wikimedia.org/wiki/File:Dau_sot_ca,_tofu_stuffed_with_pork,_in_tomato_sauce.jpg',
  original: 'https://www.hungryhuy.com/how-to-make-dau-sot-ca-vietnamese-tofu-with-tomato-sauce/',
};

export const RECIPE_PHOTOS: Record<string, { src: string; author: string; license: string; licenseUrl: string; source: string; original?: string }> = {
  'dau-hu-sot-ca-chua': {
    src: '/recipes/dau-hu-sot-ca-chua.jpg', author: 'Mickey Đại Phát', license: 'CC BY-SA 4.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    source: 'https://commons.wikimedia.org/wiki/File:Tomato-sauced_tofu.jpg',
  },
  'bo-xao-ot-chuong-hanh-tay': {
    src: '/recipes/bo-xao-ot-chuong-hanh-tay.jpg', author: 'You Le', license: 'Unsplash License', licenseUrl: 'https://unsplash.com/license',
    source: 'https://unsplash.com/photos/a-plate-of-stir-fried-beef-with-vegetables-and-vegetables-fIJdNHDnM3c',
  },
  'canh-ca-chua-trung': {
    src: '/recipes/canh-ca-chua-trung.jpg', author: 'NNU-10-HanRongrong', license: 'CC BY 3.0', licenseUrl: 'https://creativecommons.org/licenses/by/3.0/',
    source: 'https://commons.wikimedia.org/wiki/File:Tomato_and_egg_soup.jpg',
  },
  'dau-hu-nhoi-thit-sot-ca-chua': STUFFED_TOFU_PHOTO,
  'dau-hu-nhoi-thit-sot-ca': STUFFED_TOFU_PHOTO,
};
