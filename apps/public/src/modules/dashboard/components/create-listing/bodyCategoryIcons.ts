/** turbo.az category silhouette icons (fallback when API omits iconUrl). */
const BODY_CATEGORY_ICONS: Record<string, string> = {
  '1': 'https://turbo.azstatic.com/assets/shared/category/sedan-38b1401b73f9509f62b5ce62967049eb762e8c1e0129e059b665cc111faf7a24.png',
  '2': 'https://turbo.azstatic.com/assets/shared/category/hatchback_5_doors-d3274986c9bf24a0574522ec25a1426da0e0b17f6725ebefef5d7dc1405c87cf.png',
  '3': 'https://turbo.azstatic.com/assets/shared/category/coupe-dae29e0023321a849f92e70fb2a14d476faf9b7f758494f7dcf03cf77cfe8bb7.png',
  '4': 'https://turbo.azstatic.com/assets/shared/category/estate_5_doors-71f617726bca6fd6f066a4d09030f510d432d937405bed2c7bd02fe4893929e9.png',
  '5': 'https://turbo.azstatic.com/assets/shared/category/minivan-16cb636136cf1e4f19d1e0d5825bc0786f04df88171b613221ad617156bb39ee.png',
  '6': 'https://turbo.azstatic.com/assets/shared/category/pickup_double_cab-3f8a2159eaebfe8dd50580a7259a510f1f6b8509222b950c499d3466317faec5.png',
  '8': 'https://turbo.azstatic.com/assets/shared/category/roadster-33cca2c5335a79b3908e1181b31f36a814ebc1b1d101c7519da929cb6db43559.png',
  '11': 'https://turbo.azstatic.com/assets/shared/category/cabriolet-ad9f5c445c3a907491934042a766d2ba8370486e4a3ac92ef699104084c88dbc.png',
  '14': 'https://turbo.azstatic.com/assets/shared/category/van-1bcf63c08cbecca1f7edd8f7e184f53d8fa2c6dfbb96443e93c43eb468c3ed51.png',
  '21': 'https://turbo.azstatic.com/assets/shared/category/suv_5_doors-28adeec88a3a72e97be2ace86ad9b191ea42da270d2e3c341c21440c14c62d36.png',
  '28': 'https://turbo.azstatic.com/assets/shared/category/liftback-29b9fdd354f058ee862adf973ed626797003bca38c582e79525e9ee43e752261.png',
  '61': 'https://turbo.azstatic.com/assets/shared/category/fastback-bc261ac8a9e08923dcb4e32b15840df9960946620e2a49847a19cc984565d5fe.png',
  '62': 'https://turbo.azstatic.com/assets/shared/category/phaeton-1cf678beaca2d24db0d90ca7adb9f7913f27297844ed7611fb9e0bcdb5cc3a5f.png',
  '63': 'https://turbo.azstatic.com/assets/shared/category/hatchback_3_doors-0c13add8a2477242cbc428bfdc43d366d280dcced15ade02659cf1396b40caf4.png',
  '64': 'https://turbo.azstatic.com/assets/shared/category/hatchback_4_doors-cdd97f21a3b61511cf3739fcc7a8ac2fbbf9223dfde883eacdab41698a040c02.png',
  '65': 'https://turbo.azstatic.com/assets/shared/category/compact_van-2ce04edbc26dd66350749089839c1d03d5cc59e88e610abb146e1689de20f677.png',
  '66': 'https://turbo.azstatic.com/assets/shared/category/limousine-a1016ef3b717120e6835273579410a3d0d31791860723d05f3f7594c0666ee12.png',
  '67': 'https://turbo.azstatic.com/assets/shared/category/microvan-717669731b242ebc884a62cd997bf1c06b87567bac01b9a6757ba5b7db335e3b.png',
  '68': 'https://turbo.azstatic.com/assets/shared/category/suv_3_doors-e7bd6baca8308ad611ba8ce1d5c61be614f2b23a2e641e9d5d10a63db5a9c191.png',
  '69': 'https://turbo.azstatic.com/assets/shared/category/suv_open-8d02915ba595bb55c9b69f8a3506302b608d7f161a9cd1ad26f0e2476237539b.png',
  '70': 'https://turbo.azstatic.com/assets/shared/category/pickup-18ce5d79039583aaa881940d65eb744f0e5ba60a72214ee24a600495af00df1c.png',
  '71': 'https://turbo.azstatic.com/assets/shared/category/pickup_single_cab-e1003efbbc680e34d9a05463c9fe542053d1c360f742e8f3543b5ab00ef82e65.png',
  '72': 'https://turbo.azstatic.com/assets/shared/category/suv_coupe-8562ceb06d8dab35c3846e54da03eb057f58f32a06663d926d5051430c44056d.png',
  '73': 'https://turbo.azstatic.com/assets/shared/category/speedster-894ddf58745e1542ef2e50ba485792718b236e7104c09b3475fc8811bc90dc6b.png',
  '74': 'https://turbo.azstatic.com/assets/shared/category/targa-2182f8eec7cdb68388e9275051223e3ad57ebac1095ccafd48b5d5e3a92d641b.png',
  '75': 'https://turbo.azstatic.com/assets/shared/category/estate_3_doors-7a70860affaacf86027e4bc7c17b952b0b721037643ccba11514ffc5cf48971d.png',
};

export function bodyCategoryIconUrl(categoryId: string, iconUrl?: string | null): string | null {
  if (iconUrl) return iconUrl;
  return BODY_CATEGORY_ICONS[categoryId] ?? null;
}
