/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
const imgImage = `/design/61aeb994b759756c.svg`;
const imgIcon = `/design/0a15960acb2da2c6.svg`;
const imgIcon1 = `/design/eba67777a84d093e.svg`;
const imgIcon2 = `/design/f76a8e31f1bda935.svg`;
const imgVector = `/design/c613386a238efaed.svg`;
const imgVector1 = `/design/b8220551aa41434e.svg`;
const imgVector2 = `/design/b4e8a37fa468cd4f.svg`;
const imgVector3 = `/design/1f56b0ac31490c1b.svg`;
const imgVector4 = `/design/a42c8243510d9e9a.svg`;
const imgVector5 = `/design/6362616d45708b06.svg`;
const imgVector6 = `/design/6a08091a825c97a8.svg`;
const imgVector7 = `/design/8dcb5f4d38077f3d.svg`;
const imgVector8 = `/design/0c03aab6f9dce773.svg`;
const imgVector9 = `/design/470161e939f1cae2.svg`;
const imgVector10 = `/design/9c74a6c44136c3a2.svg`;
const imgVector11 = `/design/eb864b447d354f9a.svg`;
const imgVector12 = `/design/5b0f1e0321c072a9.svg`;
const imgVector13 = `/design/278fc7c4cf02636e.svg`;
const imgVector14 = `/design/3eac2c05e323d0aa.svg`;
const imgVector15 = `/design/bf32dd2cbc082a40.svg`;
const imgVector16 = `/design/879cf34a2a96c125.svg`;
const imgVector17 = `/design/cc11c73d269ff16c.svg`;
const imgVector18 = `/design/487054e9ecd205ef.svg`;
const imgVector19 = `/design/48e7a95b52519363.svg`;
const imgVector20 = `/design/2b4a365ee21cf84a.svg`;
const imgVector21 = `/design/042c491182debf54.svg`;
const imgVector22 = `/design/f5648941d20edff9.svg`;
const imgVector23 = `/design/5ff26f814b56df55.svg`;
const imgVector24 = `/design/c5532a76cd4ade7f.svg`;
const imgVector25 = `/design/e11ce582887e7559.svg`;
const imgVector26 = `/design/1960113973eeaf12.svg`;
const imgVector27 = `/design/751eb1d66f86e369.svg`;
const imgVector28 = `/design/5e40bd4d303fe6ee.svg`;
const imgVector29 = `/design/91a4962060fc7fbc.svg`;
const imgVector30 = `/design/c76c3a8d70f7a769.svg`;
const imgVector31 = `/design/6ed8e9d26bd9c68c.svg`;
const imgVector32 = `/design/e46690421f46edd3.svg`;
const imgVector33 = `/design/1bf3edf1c7d5cc6c.svg`;
const imgIcon3 = `/design/9cb9f7b5d9225ad9.svg`;
const imgIcon4 = `/design/d11239eca8ee0cec.svg`;
const imgIcon5 = `/design/68f6e44b1210c6e2.svg`;
const imgIcon6 = `/design/28f197f7ffe7ccc6.svg`;
const imgIcon7 = `/design/296722f2f005691f.svg`;
const imgIcon8 = `/design/8a13a79bf1fd7583.svg`;
const imgIcon9 = `/design/36b24fbd492bcb12.svg`;
const imgIcon10 = `/design/27aa264aafd09eeb.svg`;
const imgIcon11 = `/design/41c10a46a775b821.svg`;
const imgIcon12 = `/design/4ed2d2606c9dc9b3.svg`;
const imgIcon13 = `/design/c3e2744bffbeedd6.svg`;
const imgIcon14 = `/design/ea612c7d4970dd84.svg`;
const imgIcon15 = `/design/d54e87e085a7165b.svg`;
const imgIcon16 = `/design/904b1d7b61878938.svg`;
const imgIcon17 = `/design/bbb25cd663891585.svg`;
const imgIcon18 = `/design/2f72b0cc7011246d.svg`;
const imgImage1 = `/design/71b68b521ab8ee6e.svg`;

import { Typed, useLandingMotion } from "./LandingMotion";

const integrations = [
  { name: "Confluence", icon: imgIcon3 },
  { name: "Jira", icon: imgIcon4, href: "/docs/setup" },
  { name: "Rovo", icon: imgIcon5, href: "/docs/rovo" },
  { name: "Teamwork Graph", icon: imgIcon6 },
];

const install =
  process.env.NEXT_PUBLIC_INSTALL_URL ||
  "https://developer.atlassian.com/console/install/75d6af5b-ea0d-4695-a2d2-8ef92a92053b?signature=AYABeMrX53pN0PaiXB74x1FYkxUAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucB2YKVmKwjG%2BFGpQxjcz6mVgAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDAzeP9pzST5r7mm%2FRgIBEIA7l1WgmN%2FoOgtV%2BLOYt7aAVippcrcRPO23rYMQddyI3fOLi%2Fv4dQZAaVi0wSVHiytxOzhfcAUDwUMahXYAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgH1iZg5t7qtk7ILwF3nZCz2AAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMa9RduWvOxY%2BKJEifAgEQgDviaZhYicx2TXfI6%2FY%2FObM9a6QqW4NGK6RzOcU704nXwiIIlWRSwIgcA%2F444iMbDBi4L5%2FXfM3wDfuSbAAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAbZ8zGERrBG8fAELUwd1s0EAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAy0OsxFSI4IL2qEzjUCARCAOwsqHNO81HLAJU9kCCXoTiIWyLj56PybTj5%2FhP9v77nVg2jHtmpAcUsCHDYlCh%2FygKOVUiwdYtMOu4tiAgAAAAAMAAAQAAAAAAAAAAAAAAAAADq70CbbiFxeFvFgttdFLcT%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADKLOhb9CyN%2FWoyzx1KD7U%2BHX%2FMq0SRk2LnhwzFFI4VcG7%2B4GuUYorzlap8XA%2FlbFnvi9cM5egCQed23mXdMvtWfubI%3D&product=confluence&product=jira";
export default function Home({ mobile = false }: { mobile?: boolean }) {
  const { page, stack, replay } = useLandingMotion();
  const graphic = (
            <div className="bg-[#ece6fc] border border-[#dcd3fa] border-solid col-2 content-stretch flex flex-col h-[533.703px] items-start justify-self-stretch overflow-clip relative rounded-[24px] row-1 self-center shadow-[0px_16px_55px_-34px_#5a3eab] shrink-0">
              <div ref={stack} data-stack className="h-[437.703px] overflow-clip relative shrink-0 w-full">
                <div className="absolute inset-[0_0_-13.68%_0]">
                  <img alt="" className="absolute block inset-0 max-w-none size-full" src={imgVector} />
                </div>
                <div className="absolute contents inset-[2.74%_-2.5%_-15.16%_-0.83%]">
                  <div className="absolute inset-[0_0_-13.68%_0] mask-intersect mask-luminance mask-no-clip mask-no-repeat mask-position-[-4.607px_11.979px] mask-size-[571.318px_492.07px]"  style={{ maskImage: `url("${imgVector1}")` }}>
                    <img alt="" className="absolute block inset-0 max-w-none size-full" src={imgVector2} />
                  </div>
                </div>
                <div className="absolute inset-[59.58%_15.17%_-2.53%_13.17%]">
                  <img alt="" className="absolute block inset-0 max-w-none size-full" src={imgVector3} />
                </div>
                <div className="absolute contents inset-[23.47%_6.79%_9.26%_7.03%]">
                  <div className="absolute inset-[23.47%_6.79%_15.53%_9.21%]">
                    <div className="absolute inset-[-0.2%_-0.1%_-0.2%_-0.11%]">
                      <img alt="" className="block max-w-none size-full" src={imgVector4} />
                    </div>
                  </div>
                  <div className="absolute inset-[26.53%_15.79%_12.65%_7.03%]">
                    <div className="absolute inset-[-0.2%_-0.12%]">
                      <img alt="" className="block max-w-none size-full" src={imgVector5} />
                    </div>
                  </div>
                  <div className="absolute inset-[23.58%_15.5%_9.26%_9.67%]">
                    <div className="absolute inset-[-0.18%_0_0_0]">
                      <img alt="" className="block max-w-none size-full" src={imgVector6} />
                    </div>
                  </div>
                </div>
                <div className="absolute contents inset-[21.47%_14.03%_8.37%_15.57%]">
                  <div className="absolute inset-0 sheet" style={{ animationDelay: "80ms" }}>
                    <div className="absolute contents inset-[37.47%_14.03%_8.37%_15.57%]">
                      <div className="absolute flex inset-[39.58%_14.03%_8.37%_15.57%] items-center justify-center"  style={{ containerType: "size" }}>
                        <div className="flex-none h-[hypot(-34.225cqw,65.1863cqh)] rotate-[17.21deg] skew-x-[-24.68deg] w-[hypot(65.775cqw,34.8137cqh)]">
                          <div className="relative size-full">
                            <div className="absolute inset-[-0.43%_-0.32%]">
                              <img alt="" className="block max-w-none size-full" src={imgVector7} />
                            </div>
                          </div>
                        </div>
                      </div>
                      <div className="absolute flex inset-[37.47%_14.03%_10.48%_15.57%] items-center justify-center"  style={{ containerType: "size" }}>
                        <div className="flex-none h-[hypot(-34.225cqw,65.1863cqh)] rotate-[17.21deg] skew-x-[-24.68deg] w-[hypot(65.775cqw,34.8137cqh)]">
                          <div className="relative size-full">
                            <div className="absolute inset-[-0.43%_-0.32%]">
                              <img alt="" className="block max-w-none size-full" src={imgVector8} />
                            </div>
                          </div>
                        </div>
                      </div>
                      <div className="absolute inset-[65.47%_33.83%_17.26%_20.33%]">
                        <div className="absolute inset-[-0.58%_0]">
                          <img alt="" className="block max-w-none size-full" src={imgVector9} />
                        </div>
                      </div>
                      <div className="absolute contents inset-[47.93%_28.33%_20.01%_23.83%]"  style={{ containerType: "size" }}>
                        <div className="absolute flex inset-[47.93%_28.33%_35.76%_35.01%] items-center justify-center"  style={{ containerType: "size" }}>
                          <div className="flex-none h-[hypot(-5.27133cqw,16.6837cqh)] rotate-[17.21deg] skew-x-[-24.68deg] w-[hypot(94.7287cqw,83.3163cqh)]">
                            <p className="[word-break:break-word] font-[family-name:'Inter:Regular'] font-[400] leading-[normal] not-italic opacity-0 relative text-[#271646] text-[12.965px] whitespace-nowrap">CONFLUENCE / SOURCE NOTES</p>
                          </div>
                        </div>
                        <div className="absolute flex inset-[52.08%_33.35%_30.04%_30.37%] items-center justify-center"  style={{ containerType: "size" }}>
                          <div className="flex-none h-[hypot(-9.98792cqw,28.5356cqh)] rotate-[17.21deg] skew-x-[-24.68deg] w-[hypot(90.0121cqw,71.4644cqh)]">
                            <p className="[word-break:break-word] font-[family-name:'Inter:Bold'] font-[700] leading-[normal] not-italic opacity-0 relative text-[#271646] text-[25.066px] whitespace-nowrap">Q1 pricing sync</p>
                          </div>
                        </div>
                        <div className="absolute flex inset-[60.1%_38.27%_20.52%_23.83%] items-center justify-center"  style={{ containerType: "size" }}>
                          <div className="flex-none h-[hypot(-11.803cqw,32.5041cqh)] rotate-[17.21deg] skew-x-[-24.68deg] w-[hypot(88.197cqw,67.4959cqh)]">
                            <div className="opacity-0 relative size-full">
                              <div className="absolute inset-[-4.67%_-0.89%]">
                                <img alt="" className="block max-w-none size-full" src={imgVector10} />
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="absolute inset-0 sheet" style={{ animationDelay: "340ms" }}>
                    <div className="absolute contents inset-[29.89%_14.03%_15.95%_15.57%]">
                      <div className="absolute flex inset-[32%_14.03%_15.95%_15.57%] items-center justify-center"  style={{ containerType: "size" }}>
                        <div className="flex-none h-[hypot(-34.225cqw,65.1863cqh)] rotate-[17.21deg] skew-x-[-24.68deg] w-[hypot(65.775cqw,34.8137cqh)]">
                          <div className="relative size-full">
                            <div className="absolute inset-[-0.43%_-0.32%]">
                              <img alt="" className="block max-w-none size-full" src={imgVector11} />
                            </div>
                          </div>
                        </div>
                      </div>
                      <div className="absolute flex inset-[29.89%_14.03%_18.06%_15.57%] items-center justify-center"  style={{ containerType: "size" }}>
                        <div className="flex-none h-[hypot(-34.225cqw,65.1863cqh)] rotate-[17.21deg] skew-x-[-24.68deg] w-[hypot(65.775cqw,34.8137cqh)]">
                          <div className="relative size-full">
                            <div className="absolute inset-[-0.43%_-0.32%]">
                              <img alt="" className="block max-w-none size-full" src={imgVector12} />
                            </div>
                          </div>
                        </div>
                      </div>
                      <div className="absolute inset-[50.32%_33.83%_32.42%_20.33%]">
                        <div className="absolute inset-[-0.58%_0]">
                          <img alt="" className="block max-w-none size-full" src={imgVector13} />
                        </div>
                      </div>
                      <div className="absolute contents inset-[38.49%_26.67%_25.45%_22.4%]"  style={{ containerType: "size" }}>
                        <div className="absolute flex inset-[38.49%_40.31%_50.4%_36.33%] items-center justify-center"  style={{ containerType: "size" }}>
                          <div className="flex-none h-[hypot(-8.27383cqw,24.505cqh)] rotate-[17.21deg] skew-x-[-24.68deg] w-[hypot(91.7262cqw,75.495cqh)]">
                            <p className="[word-break:break-word] font-[family-name:'Inter:Regular'] font-[400] leading-[normal] not-italic opacity-0 relative text-[#30215b] text-[12.965px] whitespace-nowrap">TEAMWORK GRAPH</p>
                          </div>
                        </div>
                        <div className="absolute flex inset-[42.79%_29.72%_38.39%_31.59%] items-center justify-center"  style={{ containerType: "size" }}>
                          <div className="flex-none h-[hypot(-9.3636cqw,27.1009cqh)] rotate-[17.21deg] skew-x-[-24.68deg] w-[hypot(90.6364cqw,72.8991cqh)]">
                            <p className="[word-break:break-word] font-[family-name:'Inter:Bold'] font-[700] leading-[normal] not-italic opacity-0 relative text-[#271646] text-[25.066px] whitespace-nowrap">Connected work</p>
                          </div>
                        </div>
                        <div className="absolute flex inset-[53.8%_39.25%_28.19%_29.25%] items-center justify-center"  style={{ containerType: "size" }}>
                          <div className="flex-none h-[hypot(-17.7485cqw,43.7095cqh)] rotate-[17.21deg] skew-x-[-24.68deg] w-[hypot(82.2515cqw,56.2905cqh)]">
                            <div className="opacity-0 relative size-full">
                              <div className="absolute inset-[-2.69%_-0.27%_-2.66%_0]">
                                <img alt="" className="block max-w-none size-full" src={imgVector14} />
                              </div>
                            </div>
                          </div>
                        </div>
                        <div className="absolute contents inset-[51.77%_36.7%_26.15%_26.7%]"  style={{ containerType: "size" }}>
                          <div className="absolute flex inset-[55.49%_65.25%_40.45%_29.65%] items-center justify-center"  style={{ containerType: "size" }}>
                            <div className="flex-none h-[hypot(-39.8693cqw,70.4663cqh)] rotate-[17.21deg] skew-x-[-24.68deg] w-[hypot(60.1307cqw,29.5337cqh)]">
                              <div className="opacity-0 relative size-full">
                                <div className="absolute inset-[-5.13%_-4.87%]">
                                  <img alt="" className="block max-w-none size-full" src={imgVector15} />
                                </div>
                              </div>
                            </div>
                          </div>
                          <div className="absolute flex inset-[60.53%_52.37%_35.41%_42.53%] items-center justify-center"  style={{ containerType: "size" }}>
                            <div className="flex-none h-[hypot(-39.8693cqw,70.4663cqh)] rotate-[17.21deg] skew-x-[-24.68deg] w-[hypot(60.1307cqw,29.5337cqh)]">
                              <div className="opacity-0 relative size-full">
                                <div className="absolute inset-[-5.13%_-4.87%]">
                                  <img alt="" className="block max-w-none size-full" src={imgVector15} />
                                </div>
                              </div>
                            </div>
                          </div>
                          <div className="absolute flex inset-[69.78%_42.29%_26.15%_52.61%] items-center justify-center"  style={{ containerType: "size" }}>
                            <div className="flex-none h-[hypot(-39.8693cqw,70.4663cqh)] rotate-[17.21deg] skew-x-[-24.68deg] w-[hypot(60.1307cqw,29.5337cqh)]">
                              <div className="opacity-0 relative size-full">
                                <div className="absolute inset-[-5.13%_-4.87%]">
                                  <img alt="" className="block max-w-none size-full" src={imgVector15} />
                                </div>
                              </div>
                            </div>
                          </div>
                          <div className="absolute flex inset-[61.91%_36.7%_34.03%_58.2%] items-center justify-center"  style={{ containerType: "size" }}>
                            <div className="flex-none h-[hypot(-39.8693cqw,70.4663cqh)] rotate-[17.21deg] skew-x-[-24.68deg] w-[hypot(60.1307cqw,29.5337cqh)]">
                              <div className="opacity-0 relative size-full">
                                <div className="absolute inset-[-5.13%_-4.87%]">
                                  <img alt="" className="block max-w-none size-full" src={imgVector15} />
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="absolute inset-0 sheet" style={{ animationDelay: "600ms" }}>
                    <div className="absolute contents inset-[21.47%_14.03%_24.37%_15.57%]">
                      <div className="absolute flex inset-[23.58%_14.03%_24.37%_15.57%] items-center justify-center"  style={{ containerType: "size" }}>
                        <div className="flex-none h-[hypot(-34.225cqw,65.1863cqh)] rotate-[17.21deg] skew-x-[-24.68deg] w-[hypot(65.775cqw,34.8137cqh)]">
                          <div className="relative size-full">
                            <div className="absolute inset-[-0.43%_-0.32%]">
                              <img alt="" className="block max-w-none size-full" src={imgVector16} />
                            </div>
                          </div>
                        </div>
                      </div>
                      <div className="absolute contents inset-[21.47%_14.03%_26.48%_15.57%]"  style={{ containerType: "size" }}>
                        <div className="absolute flex inset-[21.47%_14.03%_26.48%_15.57%] items-center justify-center"  style={{ containerType: "size" }}>
                          <div className="flex-none h-[hypot(-34.225cqw,65.1863cqh)] rotate-[17.21deg] skew-x-[-24.68deg] w-[hypot(65.775cqw,34.8137cqh)]">
                            <div className="relative size-full">
                              <div className="absolute inset-[-0.37%_-0.27%]">
                                <img alt="" className="block max-w-none size-full" src={imgVector17} />
                              </div>
                            </div>
                          </div>
                        </div>
                        <div className="absolute flex inset-[29.2%_19.52%_38.93%_24.42%] items-center justify-center"  style={{ containerType: "size" }}>
                          <div className="flex-none h-[hypot(-17.4078cqw,43.1318cqh)] rotate-[17.21deg] skew-x-[-24.68deg] w-[hypot(82.5922cqw,56.8682cqh)]">
                            <div className="relative size-full">
                              <div className="absolute inset-[-0.53%_0]">
                                <img alt="" className="block max-w-none size-full" src={imgVector18} />
                              </div>
                            </div>
                          </div>
                        </div>
                        <div className="absolute flex inset-[24.64%_55.57%_70.48%_38.31%] items-center justify-center"  style={{ containerType: "size" }}>
                          <div className="flex-none h-[hypot(-39.8693cqw,70.4663cqh)] rotate-[17.21deg] skew-x-[-24.68deg] w-[hypot(60.1307cqw,29.5337cqh)]">
                            <div className="relative size-full">
                              <img alt="" className="absolute block inset-0 max-w-none size-full" src={imgVector19} />
                            </div>
                          </div>
                        </div>
                        <div className="absolute flex inset-[26%_57.2%_71.99%_40.04%] items-center justify-center"  style={{ containerType: "size" }}>
                          <div className="flex-none h-[hypot(-33.2123cqw,64.1509cqh)] rotate-[17.21deg] skew-x-[-24.68deg] w-[hypot(66.7877cqw,35.8491cqh)]">
                            <div className="relative size-full">
                              <div className="absolute inset-[-7.8%_-5.92%_-16.18%_-5.59%]">
                                <img alt="" className="block max-w-none size-full" src={imgVector20} />
                              </div>
                            </div>
                          </div>
                        </div>
                        <div className="absolute flex inset-[26.91%_47.31%_67.6%_43.67%] items-center justify-center"  style={{ containerType: "size" }}>
                          <div className="flex-none h-[hypot(-21.4333cqw,49.538cqh)] rotate-[17.21deg] skew-x-[-24.68deg] w-[hypot(78.5667cqw,50.462cqh)]">
                            <p className="[word-break:break-word] font-[family-name:'Inter:Bold'] font-[700] leading-[normal] not-italic relative text-[#39277a] text-[12.965px] whitespace-nowrap">QN–12</p>
                          </div>
                        </div>
                        <div className="absolute flex inset-[35.22%_18.26%_55.84%_64.99%] items-center justify-center"  style={{ containerType: "size" }}>
                          <div className="flex-none h-[hypot(-13.9588cqw,36.8607cqh)] rotate-[17.21deg] skew-x-[-24.68deg] w-[hypot(86.0412cqw,63.1393cqh)]">
                            <div className="relative size-full">
                              <img alt="" className="absolute block inset-0 max-w-none size-full" src={imgVector21} />
                            </div>
                          </div>
                        </div>
                        <div className="absolute flex inset-[37.04%_31.08%_61.74%_67.39%] items-center justify-center"  style={{ containerType: "size" }}>
                          <div className="flex-none h-[hypot(-39.8693cqw,70.4663cqh)] rotate-[17.21deg] skew-x-[-24.68deg] w-[hypot(60.1307cqw,29.5337cqh)]">
                            <div className="relative size-full">
                              <img alt="" className="absolute block inset-0 max-w-none size-full" src={imgVector22} />
                            </div>
                          </div>
                        </div>
                        <div className="absolute flex inset-[37.26%_20.65%_57.46%_68.98%] items-center justify-center"  style={{ containerType: "size" }}>
                          <div className="flex-none h-[hypot(-11.6528cqw,32.1867cqh)] rotate-[17.21deg] skew-x-[-24.68deg] w-[hypot(88.3472cqw,67.8133cqh)]">
                            <p className="[word-break:break-word] font-[family-name:'Inter:Bold'] font-[700] leading-[normal] not-italic relative text-[#215338] text-[8.643px] whitespace-nowrap">CONFIRMED</p>
                          </div>
                        </div>
                        <div className="absolute flex inset-[31.84%_27.67%_48.93%_32.6%] items-center justify-center"  style={{ containerType: "size" }}>
                          <div className="flex-none h-[hypot(-9.1193cqw,26.5293cqh)] rotate-[17.21deg] skew-x-[-24.68deg] w-[hypot(90.8807cqw,73.4707cqh)]">
                            <p className="[word-break:break-word] face-Space_Grotesk font-[700] leading-[normal] relative text-[#21163c] text-[23.337px] whitespace-nowrap">Retire the free tier</p>
                          </div>
                        </div>
                        <div className="absolute flex inset-[36.27%_34.96%_46.12%_29.45%] items-center justify-center"  style={{ containerType: "size" }}>
                          <div className="flex-none h-[hypot(-10.1819cqw,28.9738cqh)] rotate-[17.21deg] skew-x-[-24.68deg] w-[hypot(89.8181cqw,71.0262cqh)]">
                            <p className="[word-break:break-word] face-Space_Grotesk font-[700] leading-[normal] relative text-[#21163c] text-[23.337px] whitespace-nowrap">from February 1.</p>
                          </div>
                        </div>
                        <div className="absolute flex inset-[46.15%_63.23%_47.45%_24.49%] items-center justify-center"  style={{ containerType: "size" }}>
                          <div className="flex-none h-[hypot(-12.7839cqw,34.5318cqh)] rotate-[17.21deg] skew-x-[-24.68deg] w-[hypot(87.2161cqw,65.4682cqh)]">
                            <p className="[word-break:break-word] font-[family-name:'Inter:Regular'] font-[400] leading-[normal] not-italic relative text-[#523e80] text-[10.372px] whitespace-nowrap">DECIDED BY</p>
                          </div>
                        </div>
                        <div className="absolute flex inset-[49.01%_56.62%_40.18%_21.73%] items-center justify-center"  style={{ containerType: "size" }}>
                          <div className="flex-none h-[hypot(-10.6018cqw,29.9106cqh)] rotate-[17.21deg] skew-x-[-24.68deg] w-[hypot(89.3982cqw,70.0894cqh)]">
                            <p className="[word-break:break-word] face-DM_Sans font-[700] leading-[normal] relative text-[#21163c] text-[14.694px] whitespace-nowrap" style={{ fontVariationSettings: '"opsz" 14' }}>Ada · Marketing</p>
                          </div>
                        </div>
                        <div className="absolute flex inset-[59.98%_36.22%_33%_54.04%] items-center justify-center"  style={{ containerType: "size" }}>
                          <div className="flex-none h-[hypot(-32.3414cqw,63.2368cqh)] rotate-[17.21deg] skew-x-[-24.68deg] w-[hypot(67.6586cqw,36.7632cqh)]">
                            <div className="relative size-full">
                              <div className="absolute inset-[-2.48%_-1.31%_-2.48%_-2.77%]">
                                <img alt="" className="block max-w-none size-full" src={imgVector23} />
                              </div>
                            </div>
                          </div>
                        </div>
                        <div className="absolute contents inset-[58.96%_34.94%_31.99%_52.76%]"  style={{ containerType: "size" }}>
                          <div className="absolute flex inset-[58.96%_41.53%_39%_55.92%] items-center justify-center"  style={{ containerType: "size" }}>
                            <div className="flex-none h-[hypot(-39.8693cqw,70.4663cqh)] rotate-[17.21deg] skew-x-[-24.68deg] w-[hypot(60.1307cqw,29.5337cqh)]">
                              <div className="relative size-full">
                                <div className="absolute inset-[-7.7%_-7.3%]">
                                  <img alt="" className="block max-w-none size-full" src={imgVector24} />
                                </div>
                              </div>
                            </div>
                          </div>
                          <div className="absolute flex inset-[60.46%_37.7%_37.5%_59.75%] items-center justify-center"  style={{ containerType: "size" }}>
                            <div className="flex-none h-[hypot(-39.8693cqw,70.4663cqh)] rotate-[17.21deg] skew-x-[-24.68deg] w-[hypot(60.1307cqw,29.5337cqh)]">
                              <div className="relative size-full">
                                <div className="absolute inset-[-7.7%_-7.3%]">
                                  <img alt="" className="block max-w-none size-full" src={imgVector24} />
                                </div>
                              </div>
                            </div>
                          </div>
                          <div className="absolute flex inset-[64.84%_37.28%_33.13%_60.17%] items-center justify-center"  style={{ containerType: "size" }}>
                            <div className="flex-none h-[hypot(-39.8693cqw,70.4663cqh)] rotate-[17.21deg] skew-x-[-24.68deg] w-[hypot(60.1307cqw,29.5337cqh)]">
                              <div className="relative size-full">
                                <div className="absolute inset-[-7.7%_-7.3%]">
                                  <img alt="" className="block max-w-none size-full" src={imgVector24} />
                                </div>
                              </div>
                            </div>
                          </div>
                          <div className="absolute flex inset-[64.3%_42.39%_33.67%_55.06%] items-center justify-center"  style={{ containerType: "size" }}>
                            <div className="flex-none h-[hypot(-39.8693cqw,70.4663cqh)] rotate-[17.21deg] skew-x-[-24.68deg] w-[hypot(60.1307cqw,29.5337cqh)]">
                              <div className="relative size-full">
                                <div className="absolute inset-[-7.7%_-7.3%]">
                                  <img alt="" className="block max-w-none size-full" src={imgVector24} />
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="absolute contents inset-[17.26%_8.17%_3.58%_6%]">
                  <div className="absolute inset-0 callout" style={{ animationDelay: "1210ms" }}>
                    <div className="absolute inset-[18.11%_10.5%_74.32%_68.5%]">
                      <img alt="" className="absolute block inset-0 max-w-none size-full" src={imgVector25} />
                    </div>
                    <div className="absolute inset-[17.26%_10.5%_75.16%_68.5%]">
                      <div className="absolute inset-[-1.39%_-0.4%]">
                        <img alt="" className="block max-w-none size-full" src={imgVector26} />
                      </div>
                    </div>
                    <div className="absolute inset-[20.42%_28.83%_78.32%_70.17%]">
                      <img alt="" className="absolute block inset-0 max-w-none size-full" src={imgVector27} />
                    </div>
                    <p className="[word-break:break-word] absolute font-[family-name:'Inter:Bold'] font-[700] inset-[19.26%_14.83%_77.54%_72.33%] leading-[normal] not-italic text-[#30215b] text-[11.979px] whitespace-nowrap">01 / PEOPLE</p>
                  </div>
                  <div className="absolute inset-0 callout" style={{ animationDelay: "1110ms" }}>
                    <div className="absolute inset-[77.68%_76.17%_14.74%_6%]">
                      <img alt="" className="absolute block inset-0 max-w-none size-full" src={imgVector28} />
                    </div>
                    <div className="absolute inset-[76.84%_76.17%_15.58%_6%]">
                      <div className="absolute inset-[-1.39%_-0.47%]">
                        <img alt="" className="block max-w-none size-full" src={imgVector29} />
                      </div>
                    </div>
                    <div className="absolute inset-[80%_91.33%_18.74%_7.67%]">
                      <img alt="" className="absolute block inset-0 max-w-none size-full" src={imgVector27} />
                    </div>
                    <p className="[word-break:break-word] absolute font-[family-name:'Inter:Bold'] font-[700] inset-[78.84%_77.87%_17.96%_9.83%] leading-[normal] not-italic text-[#30215b] text-[11.979px] whitespace-nowrap">02 / GOALS</p>
                  </div>
                  <div className="absolute inset-0 callout" style={{ animationDelay: "1010ms" }}>
                    <div className="absolute inset-[88.84%_8.17%_3.58%_73.67%]">
                      <img alt="" className="absolute block inset-0 max-w-none size-full" src={imgVector30} />
                    </div>
                    <div className="absolute inset-[88%_8.17%_4.42%_73.67%]">
                      <div className="absolute inset-[-1.39%_-0.46%]">
                        <img alt="" className="block max-w-none size-full" src={imgVector31} />
                      </div>
                    </div>
                    <div className="absolute inset-[91.16%_23.67%_7.58%_75.33%]">
                      <img alt="" className="absolute block inset-0 max-w-none size-full" src={imgVector27} />
                    </div>
                    <p className="[word-break:break-word] absolute font-[family-name:'Inter:Bold'] font-[700] inset-[90%_10.93%_6.8%_77.5%] leading-[normal] not-italic text-[#30215b] text-[11.979px] whitespace-nowrap">03 / WORK</p>
                  </div>
                </div>
                <div className="absolute contents inset-[19.79%_5.83%_7.79%_4.67%]">
                  <div className="absolute inset-[19.79%_5.83%_7.79%_4.67%]">
                    <img alt="" className="absolute block inset-0 max-w-none size-full" src={imgVector32} />
                  </div>
                  <div className="absolute inset-[45.47%_7.17%_53.26%_91.83%]">
                    <div className="absolute inset-[-11.67%]">
                      <img alt="" className="block max-w-none size-full" src={imgVector33} />
                    </div>
                  </div>
                  <div className="absolute inset-[55.58%_89%_43.16%_10%]">
                    <div className="absolute inset-[-11.67%]">
                      <img alt="" className="block max-w-none size-full" src={imgVector33} />
                    </div>
                  </div>
                </div>
              </div>
              <div className="content-stretch flex flex-col items-start pb-[16px] px-[20px] relative shrink-0 w-full">
                <div className="border-[#ad9bcf] border-solid border-t content-stretch flex flex-col items-start pt-[12px] relative shrink-0 w-full">
                  <div className="content-stretch flex items-center justify-between relative shrink-0 w-full">
                    <div className="content-stretch flex flex-col items-start relative shrink-0">
                      <button type="button" onClick={replay} aria-label="Explore layers · Replay stacking animation" className="[word-break:break-word] face-Consolas leading-[21px] not-italic relative shrink-0 text-[#463579] text-[length:14px] tracking-[1.12px] uppercase whitespace-nowrap">Explore layers</button>
                    </div>
                    <div className="content-stretch flex flex-col items-start relative shrink-0">
                      <p className="[word-break:break-word] face-Consolas leading-[21px] not-italic relative shrink-0 text-[#463579] text-[length:14px] tracking-[1.12px] uppercase whitespace-nowrap">03 / Confirmed decision</p>
                    </div>
                  </div>
                  <div className="h-[44px] relative shrink-0 w-full"  />
                </div>
              </div>
              <p className="[word-break:break-word] absolute face-Consolas leading-[21px] left-[20px] not-italic text-[#463579] text-[length:14px] top-[20px] tracking-[1.12px] uppercase whitespace-nowrap">Decision system</p>
            </div>
  );
  const slider = (
          <div className="bg-[#f3effa] border-[#e0d8ef] border-b border-solid border-t content-stretch flex flex-col items-start relative shrink-0 w-full">
            <div data-reveal className="content-stretch flex items-center justify-between max-w-[1360px] px-[56px] py-[24px] relative shrink-0 w-[1280px]">
              <div className="content-stretch flex flex-col items-start relative shrink-0">
                <p className="[word-break:break-word] face-Consolas leading-[21px] not-italic relative shrink-0 text-[#594c72] text-[length:14px] tracking-[1.12px] uppercase whitespace-nowrap">Connected to your work</p>
              </div>
              <div className="integration-slider">
                {[false, true].map(copy => (
                  <div className="integration-row" key={String(copy)} aria-hidden={copy}>
                    {integrations.map(({ name, icon, href }) => (
                      <div key={name} className="flex items-center gap-[10px] whitespace-nowrap">
                        <img alt="" width="23" height="23" src={icon} />
                        {href ? <a href={href} tabIndex={copy ? -1 : 0}>{name}</a> : name}
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>
  );
  if (mobile) return (
    <div ref={page} className="phone landing">
      <section>
        <small>Built for Atlassian Codegeist 2026</small>
        <h1 data-type><Typed delay={0}>The wise memory of every decision </Typed><em><Typed delay={924}>your team makes.</Typed></em></h1>
        <p data-reveal>Capture decisions in Confluence and Jira, connect them through the Teamwork Graph, and ask why in Rovo.</p>
        <div className="actions"><a href={install} target="_blank" rel="noopener noreferrer">Install Qeelnote ↗</a><a href="#demo">Explore the demo</a></div>
        <p className="pronunciation">/KEEL-note/ · From <i>Aqeel</i> (عقيل), meaning “wise.”</p>
        <div className="phone-art">{graphic}</div>
      </section>
      {slider}
      <section id="how">
        <small>01 / How it works</small>
        <h2 data-type><Typed delay={0}>From scattered notes to decisions you can find.</Typed></h2>
        {[
          ["Capture the call.", "Record a decision in Confluence, on a Jira work item, or from Rovo chat. Qeelnote can also suggest decisions from recent changes. A person always confirms before anything is saved."],
          ["Connect the context.", "See which people, teams, goals, projects, and work items a decision touches in the Teamwork Graph. Spot conflicting decisions and see which ones are due for review."],
          ["Ask why, anytime.", "Ask Qeelnote in Rovo to explain a past decision. Get the rationale, who made the call, and a citation that takes you back to the original source."],
        ].map(([title, body], i) => <article key={title} data-reveal>
          <small>0{i+1}</small><h3 data-type><Typed delay={0}>{title}</Typed></h3><p>{body}</p>
        </article>)}
      </section>
      <section id="demo">
        <DemoVideo/>
        <small>02 / Product demo</small>
        <h2 data-type><Typed delay={0}>One decision. The whole story.</Typed></h2>
        <p>Follow a pricing decision at Northwind Travel, from a line in meeting notes to a cited answer in Rovo.</p>
        <article data-reveal>
          <small>AI suggestion · Q1 pricing sync</small>
          <h3 data-type><Typed delay={0}>Retire the free tier from February 1.</Typed></h3>
          <p>“We will drop the free tier from Feb 1 so the team can focus on paid plans.”</p>
          <div className="actions"><Link href="/docs/setup">Learn how to confirm</Link></div>
        </article>
        <nav><Link href="/docs/ai">Discover</Link><Link href="/docs/ai">Resolve</Link><Link href="/docs/setup">Connect</Link><Link href="/docs/rovo">Ask Rovo</Link></nav>
      </section>
      <section>
        <small>03 / Get started</small>
        <h2 data-type><Typed delay={0}>Give your team a decision memory.</Typed></h2>
        <p>See how to choose which spaces to scan, confirm your first decision, and ask Rovo why it was made.</p>
        <div className="actions"><Link href="/docs/setup">Read the setup guide →</Link></div>
        <nav><Link href="/docs/setup">Setup</Link><Link href="/docs/rovo">Ask Qeelnote</Link><Link href="/docs/setup">Setup guide</Link></nav>
      </section>
    </div>
  );
  return (
    <div ref={page} className="bg-[#fbf9f6] content-stretch flex flex-col items-start relative size-full">
      <div className="content-stretch flex flex-col items-start relative shrink-0 w-full">
        <div className="border-[#e3def0] border-b border-solid content-stretch flex flex-col items-start relative shrink-0 w-full">
          <div className="content-stretch flex h-[76px] items-center justify-between max-w-[1360px] min-h-[76px] px-[56px] relative shrink-0 w-[1280px]">
            <div className="h-[44px] min-h-[44px] relative shrink-0 w-[145.781px]">
              <div className="absolute left-0 size-[34px] top-[5px]">
                <img alt="" className="absolute block inset-0 max-w-none size-full" src={imgImage} />
              </div>
              <Link href="/" className="[word-break:break-word] absolute face-Space_Grotesk font-[700] leading-[37.5px] left-[44px] text-[#261d35] text-[25px] top-[3.25px] tracking-[-1.75px] whitespace-nowrap">Qeelnote</Link>
              <p className="[word-break:break-word] absolute face-Space_Grotesk font-[700] leading-[37.5px] left-[140.08px] text-[#553ac5] text-[25px] top-[3.25px] tracking-[-1.75px] whitespace-nowrap">.</p>
            </div>
            <div className="content-stretch flex gap-[28px] items-start justify-center relative shrink-0">
              <div className="content-stretch flex items-center min-h-[44px] relative self-stretch shrink-0">
                <a href="#how" className="[word-break:break-word] face-DM_Sans font-[600] leading-[20px] relative shrink-0 text-[#4c465d] text-[length:14px] tracking-[0px] whitespace-nowrap"  style={{ fontVariationSettings: '"opsz" 14' }}>How it works</a>
              </div>
              <div className="content-stretch flex items-center min-h-[44px] relative self-stretch shrink-0">
                <a href="#demo" className="[word-break:break-word] face-DM_Sans font-[600] leading-[20px] relative shrink-0 text-[#4c465d] text-[length:14px] tracking-[0px] whitespace-nowrap"  style={{ fontVariationSettings: '"opsz" 14' }}>Demo</a>
              </div>
              <div className="content-stretch flex items-center min-h-[44px] relative self-stretch shrink-0">
                <Link href="/docs/setup" className="[word-break:break-word] face-DM_Sans font-[600] leading-[20px] relative shrink-0 text-[#4c465d] text-[length:14px] tracking-[0px] whitespace-nowrap"  style={{ fontVariationSettings: '"opsz" 14' }}>Docs</Link>
              </div>
            </div>
            <div className="border border-[#c9bfdc] border-solid content-stretch flex gap-[8px] items-center min-h-[44px] px-[14px] relative rounded-[8px] shrink-0">
              <a href={install} target="_blank" rel="noopener noreferrer" className="[word-break:break-word] face-DM_Sans font-[700] leading-[20px] relative shrink-0 text-[#261d35] text-[length:14px] tracking-[0px] whitespace-nowrap"  style={{ fontVariationSettings: '"opsz" 14' }}>Install</a>
              <div className="relative shrink-0 size-[16px]">
                <img alt="" className="absolute block inset-0 max-w-none size-full" src={imgIcon} />
              </div>
            </div>
          </div>
        </div>
        <div className="content-stretch flex flex-col items-start relative shrink-0 w-full">
          <div className="gap-x-[36px] gap-y-[36px] grid grid-cols-[__577.09px_554.91px] grid-rows-[_533.70px] max-w-[1360px] pb-[55px] pt-[53px] px-[56px] relative shrink-0 w-full">
            <div className="col-1 content-stretch flex flex-col h-[477.672px] items-start justify-self-stretch relative row-1 self-center shrink-0">
              <div className="h-[59px] relative shrink-0 w-full">
                <div className="absolute bg-[#f0eafe] border border-[#d9cdef] border-solid content-stretch flex gap-[8px] h-[35px] items-center left-0 px-[12px] py-[6px] rounded-[33554400px] top-0">
                  <div className="bg-[#6746cf] relative rounded-[33554400px] shrink-0 size-[8px]"  />
                  <p className="[word-break:break-word] face-Consolas leading-[21px] not-italic relative shrink-0 text-[#47328c] text-[length:14px] tracking-[1.12px] uppercase whitespace-nowrap">Built for Atlassian Codegeist 2026</p>
                </div>
              </div>
              <div className="content-stretch flex flex-col items-start max-w-[720px] relative shrink-0 w-full">
                <div role="heading" aria-level={1} className="[word-break:break-word] face-Space_Grotesk font-[700] leading-[0] relative shrink-0 text-[#261d35] text-[71.04px] tracking-[-5.5411px] whitespace-nowrap">
                  <p data-type className="font-bold leading-[70.33px] mb-0 whitespace-pre"><Typed delay={0}>The wise memory</Typed></p>
                  <p data-type className="font-bold leading-[70.33px] mb-0 whitespace-pre"><Typed delay={420}>{` of every decision`}</Typed></p>
                  <p data-type className="font-bold leading-[70.33px] text-[#5437c1] whitespace-pre"><Typed delay={924}>your team makes.</Typed></p>
                </div>
              </div>
              <div data-reveal className="content-stretch flex flex-col items-start pt-[24px] relative shrink-0">
                <p className="[word-break:break-word] face-DM_Sans font-[400] leading-[31.35px] relative shrink-0 text-[#494258] text-[19px] tracking-[0px] w-[510px]"  style={{ fontVariationSettings: '"opsz" 14' }}>Capture decisions in Confluence and Jira, connect them through the Teamwork Graph, and ask why in Rovo.</p>
              </div>
              <div data-reveal className="content-stretch flex gap-[12px] h-[76px] items-start pt-[28px] relative shrink-0 w-[577.094px]">
                <div className="bg-[#4732b9] content-stretch flex gap-[10px] h-full items-center justify-center min-h-[48px] px-[20px] relative rounded-[8px] shrink-0">
                  <a href={install} target="_blank" rel="noopener noreferrer" className="[word-break:break-word] face-DM_Sans font-[700] leading-[20px] relative shrink-0 text-[color:white] text-[length:14px] tracking-[0px] whitespace-nowrap"  style={{ fontVariationSettings: '"opsz" 14' }}>Install Qeelnote</a>
                  <div className="relative shrink-0 size-[17px]">
                    <img alt="" className="absolute block inset-0 max-w-none size-full" src={imgIcon1} />
                  </div>
                </div>
                <div className="bg-[#ffffff80] border border-[#ccc5dc] border-solid content-stretch flex gap-[10px] h-full items-center justify-center min-h-[48px] px-[20px] relative rounded-[8px] shrink-0">
                  <div className="relative shrink-0 size-[17px]">
                    <img alt="" className="absolute block inset-0 max-w-none size-full" src={imgIcon2} />
                  </div>
                  <a href="#demo" className="[word-break:break-word] face-DM_Sans font-[700] leading-[20px] relative shrink-0 text-[#261d35] text-[length:14px] tracking-[0px] whitespace-nowrap"  style={{ fontVariationSettings: '"opsz" 14' }}>Explore the demo</a>
                </div>
              </div>
              <div className="content-stretch flex flex-col items-start pt-[24px] relative shrink-0 w-full">
                <div className="[word-break:break-word] h-[21px] relative shrink-0 tracking-[0px] w-full whitespace-nowrap">
                  <p className="absolute face-Consolas leading-[20px] left-0 not-italic text-[#5339a8] text-[length:14px] top-px">/KEEL-note/</p>
                  <p className="absolute face-DM_Sans font-[400] leading-[20px] left-[92.67px] text-[#4c445e] text-[length:14px] top-0"  style={{ fontVariationSettings: '"opsz" 14' }}>·</p>
                  <p className="absolute face-DM_Sans font-normal leading-[0] left-[103.45px] text-[#4c445e] text-[0px] top-0" dir="auto"  style={{ fontVariationSettings: '"opsz" 14' }}>
                    <span className="leading-[20px] text-[14px]">{`From `}</span>
                    <span className="face-DM_Sans italic leading-[20px] text-[14px]" style={{ fontVariationSettings: '"opsz" 14' }}>
                      Aqeel
                    </span>
                    <span className="leading-[20px] text-[14px]">{` (عقيل), meaning “wise.”`}</span>
                  </p>
                </div>
              </div>
            </div>
            {graphic}
          </div>
          {slider}
          <div className="content-stretch flex flex-col items-start max-w-[1360px] px-[56px] py-[84px] relative shrink-0 w-full">
            <div className="content-stretch flex flex-col items-start relative shrink-0 w-full">
              <div className="content-stretch flex flex-col items-start relative shrink-0 w-full">
                <p id="how" className="[word-break:break-word] face-Consolas leading-[21px] not-italic relative shrink-0 text-[#563aa4] text-[length:14px] tracking-[1.12px] uppercase whitespace-nowrap">01 / How it works</p>
              </div>
              <div className="content-stretch flex flex-col h-[156px] items-start max-w-[820px] pt-[12px] relative shrink-0 w-[820px]">
                <div role="heading" aria-level={2} className="[word-break:break-word] face-Space_Grotesk font-[700] leading-[0] relative shrink-0 text-[#261d35] text-[length:72px] tracking-[-5.04px] whitespace-nowrap">
                  <p data-type className="leading-[72px] mb-0 whitespace-pre"><Typed delay={0}>From scattered notes to</Typed></p>
                  <p data-type className="leading-[72px] whitespace-pre"><Typed delay={644}>{` decisions you can find.`}</Typed></p>
                </div>
              </div>
            </div>
            <div className="content-stretch flex flex-col items-start pt-[32px] relative shrink-0 w-full">
              <div className="gap-x-[16px] gap-y-[16px] grid grid-cols-[___378.66px_378.67px_378.66px] grid-rows-[_291.75px] relative shrink-0 w-full">
                <div data-reveal className="bg-[#f9f6fe] border border-[#e1d8f0] border-solid col-1 content-stretch flex flex-col items-start justify-self-stretch p-[24px] relative rounded-[16px] row-1 self-stretch shrink-0">
                  <div className="content-stretch flex items-center justify-between relative shrink-0 w-full">
                    <div className="bg-[#ebe1ff] grid grid-cols-[_44px] grid-rows-[_44px] relative rounded-[8px] shrink-0 size-[44px]">
                      <div className="col-1 justify-self-center relative row-1 self-center shrink-0 size-[20px]">
                        <img alt="" className="absolute block inset-0 max-w-none size-full" src={imgIcon7} />
                      </div>
                    </div>
                    <div className="content-stretch flex flex-col items-start relative shrink-0">
                      <p className="[word-break:break-word] face-Consolas leading-[21px] not-italic relative shrink-0 text-[#69578a] text-[length:14px] tracking-[1.12px] uppercase whitespace-nowrap">01</p>
                    </div>
                  </div>
                  <div className="content-stretch flex flex-col h-[58px] items-start pt-[24px] relative shrink-0 w-[328.656px]">
                    <p role="heading" aria-level={3} data-type className="[word-break:break-word] face-Space_Grotesk font-[700] leading-[33.75px] relative shrink-0 text-[#261d35] text-[27px] tracking-[-0.675px] whitespace-nowrap"><Typed delay={0}>Capture the call.</Typed></p>
                  </div>
                  <div className="content-stretch flex flex-col items-start pt-[10px] relative shrink-0 w-full">
                    <p className="[word-break:break-word] face-DM_Sans font-[400] leading-[26px] relative shrink-0 text-[#51465f] text-[length:16px] tracking-[0px] w-[328.656px]"  style={{ fontVariationSettings: '"opsz" 14' }}>Record a decision in Confluence, on a Jira work item, or from Rovo chat. Qeelnote can also suggest decisions from recent changes. A person always confirms before anything is saved.</p>
                  </div>
                </div>
                <div data-reveal className="bg-[#f9f6fe] border border-[#e1d8f0] border-solid col-2 content-stretch flex flex-col items-start justify-self-stretch p-[24px] relative rounded-[16px] row-1 self-stretch shrink-0">
                  <div className="content-stretch flex items-center justify-between relative shrink-0 w-full">
                    <div className="bg-[#ebe1ff] grid grid-cols-[_44px] grid-rows-[_44px] relative rounded-[8px] shrink-0 size-[44px]">
                      <div className="col-1 justify-self-center relative row-1 self-center shrink-0 size-[20px]">
                        <img alt="" className="absolute block inset-0 max-w-none size-full" src={imgIcon8} />
                      </div>
                    </div>
                    <div className="content-stretch flex flex-col items-start relative shrink-0">
                      <p className="[word-break:break-word] face-Consolas leading-[21px] not-italic relative shrink-0 text-[#69578a] text-[length:14px] tracking-[1.12px] uppercase whitespace-nowrap">02</p>
                    </div>
                  </div>
                  <div className="content-stretch flex flex-col h-[58px] items-start pt-[24px] relative shrink-0 w-[328.672px]">
                    <p role="heading" aria-level={3} data-type className="[word-break:break-word] face-Space_Grotesk font-[700] leading-[33.75px] relative shrink-0 text-[#261d35] text-[27px] tracking-[-0.675px] whitespace-nowrap"><Typed delay={0}>Connect the context.</Typed></p>
                  </div>
                  <div className="content-stretch flex flex-col items-start pt-[10px] relative shrink-0 w-full">
                    <p className="[word-break:break-word] face-DM_Sans font-[400] leading-[26px] relative shrink-0 text-[#51465f] text-[length:16px] tracking-[0px] w-[328.672px]"  style={{ fontVariationSettings: '"opsz" 14' }}>See which people, teams, goals, projects, and work items a decision touches in the Teamwork Graph. Spot conflicting decisions and see which ones are due for review.</p>
                  </div>
                </div>
                <div data-reveal className="bg-[#f9f6fe] border border-[#e1d8f0] border-solid col-3 content-stretch flex flex-col items-start justify-self-stretch p-[24px] relative rounded-[16px] row-1 self-stretch shrink-0">
                  <div className="content-stretch flex items-center justify-between relative shrink-0 w-full">
                    <div className="bg-[#ebe1ff] grid grid-cols-[_44px] grid-rows-[_44px] relative rounded-[8px] shrink-0 size-[44px]">
                      <div className="col-1 justify-self-center relative row-1 self-center shrink-0 size-[20px]">
                        <img alt="" className="absolute block inset-0 max-w-none size-full" src={imgIcon9} />
                      </div>
                    </div>
                    <div className="content-stretch flex flex-col items-start relative shrink-0">
                      <p className="[word-break:break-word] face-Consolas leading-[21px] not-italic relative shrink-0 text-[#69578a] text-[length:14px] tracking-[1.12px] uppercase whitespace-nowrap">03</p>
                    </div>
                  </div>
                  <div className="content-stretch flex flex-col h-[58px] items-start pt-[24px] relative shrink-0 w-[328.656px]">
                    <p role="heading" aria-level={3} data-type className="[word-break:break-word] face-Space_Grotesk font-[700] leading-[33.75px] relative shrink-0 text-[#261d35] text-[27px] tracking-[-0.675px] whitespace-nowrap"><Typed delay={0}>Ask why, anytime.</Typed></p>
                  </div>
                  <div className="content-stretch flex flex-col items-start pt-[10px] relative shrink-0 w-full">
                    <p className="[word-break:break-word] face-DM_Sans font-[400] leading-[26px] relative shrink-0 text-[#51465f] text-[length:16px] tracking-[0px] w-[328.656px]"  style={{ fontVariationSettings: '"opsz" 14' }}>Ask Qeelnote in Rovo to explain a past decision. Get the rationale, who made the call, and a citation that takes you back to the original source.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div className="bg-[#f3edf9] border-[#e4d9f1] border-b border-solid border-t content-stretch flex flex-col items-start py-[80px] relative shrink-0 w-full">
            <div className="content-stretch flex flex-col items-start max-w-[1360px] px-[56px] relative shrink-0 w-[1280px]">
              <div className="content-stretch flex flex-col items-center relative shrink-0 w-full">
                <div className="content-stretch flex flex-col items-start max-w-[680px] relative shrink-0 w-[680px]">
                  <div className="content-stretch flex flex-col items-center relative shrink-0 w-full">
                    <p id="demo" className="[word-break:break-word] face-Consolas leading-[21px] not-italic relative shrink-0 text-[#5c419a] text-[length:14px] text-center tracking-[1.12px] uppercase whitespace-nowrap">02 / Product demo</p>
                    <DemoVideo/>
                  </div>
                  <div className="content-stretch flex flex-col items-center pt-[12px] relative shrink-0 w-full">
                    <p role="heading" aria-level={2} data-type className="[word-break:break-word] face-Space_Grotesk font-[700] leading-[77.52px] relative shrink-0 text-[#251b37] text-[76px] text-center tracking-[-5.32px] w-[680px]"><Typed delay={0}>One decision. The whole story.</Typed></p>
                  </div>
                  <div data-reveal className="content-stretch flex flex-col items-center pt-[16px] relative shrink-0 w-full">
                    <p className="[word-break:break-word] face-DM_Sans font-[400] leading-[27.625px] relative shrink-0 text-[#504263] text-[17px] text-center tracking-[0px] w-[470px]"  style={{ fontVariationSettings: '"opsz" 14' }}>Follow a pricing decision at Northwind Travel, from a line in meeting notes to a cited answer in Rovo.</p>
                  </div>
                </div>
              </div>
              <div data-reveal className="content-stretch flex flex-col items-start pt-[32px] relative shrink-0 w-[1168px]">
                <div className="content-stretch flex items-center justify-between relative shrink-0 w-full">
                  <div className="content-stretch flex flex-col items-start relative shrink-0">
                    <p className="[word-break:break-word] face-Consolas leading-[21px] not-italic relative shrink-0 text-[#55466d] text-[length:14px] tracking-[1.12px] uppercase whitespace-nowrap">Northwind Travel</p>
                  </div>
                  <div className="bg-[white] content-stretch flex flex-col items-start px-[12px] py-[4px] relative rounded-[33554400px] shrink-0">
                    <p className="[word-break:break-word] face-DM_Sans font-[700] leading-[16px] relative shrink-0 text-[#43335b] text-[length:12px] tracking-[0px] whitespace-nowrap"  style={{ fontVariationSettings: '"opsz" 14' }}>Illustration · sample data</p>
                  </div>
                </div>
                <div className="content-stretch flex flex-col items-start pt-[12px] relative shrink-0 w-full">
                  <div className="gap-x-[12px] gap-y-[12px] grid grid-cols-[____566px_188.66px_188.67px_188.67px] grid-rows-[_421.25px] relative shrink-0 w-full">
                    <div className="bg-[#e8dcff] border border-[#cfc0e4] border-solid col-1 content-stretch flex flex-col items-start justify-self-stretch min-h-[420px] overflow-clip p-[16px] relative rounded-[22px] row-1 self-stretch shadow-[0px_18px_30px_-22px_#573897] shrink-0">
                      <div className="content-stretch flex gap-[10px] items-center min-h-[48px] px-[4px] relative rounded-[8px] shrink-0 w-[532px]">
                        <div className="bg-[#ffffffcc] grid grid-cols-[_36px] grid-rows-[_36px] relative rounded-[33554400px] shrink-0 size-[36px]">
                          <div className="col-1 justify-self-center relative row-1 self-center shrink-0 size-[18px]">
                            <img alt="" className="absolute block inset-0 max-w-none size-full" src={imgIcon10} />
                          </div>
                        </div>
                        <div className="content-stretch flex flex-col items-start relative shrink-0">
                          <Link href="/docs/ai" data-type className="[word-break:break-word] face-Space_Grotesk font-[700] leading-[25px] relative shrink-0 text-[#30204b] text-[length:20px] tracking-[0px] whitespace-nowrap"><Typed delay={0}>Discover</Typed></Link>
                        </div>
                        <div className="content-stretch flex flex-[1_0_0] items-start justify-end min-w-px relative">
                          <div className="content-stretch flex flex-col items-start relative shrink-0">
                            <p className="[word-break:break-word] face-Consolas leading-[20px] not-italic relative shrink-0 text-[#30204b] text-[length:14px] tracking-[0px] whitespace-nowrap">01</p>
                          </div>
                        </div>
                      </div>
                      <div className="content-stretch flex flex-col items-start pb-[12px] pt-[4px] px-[4px] relative shrink-0 w-full">
                        <p className="[word-break:break-word] face-DM_Sans font-[400] leading-[22.75px] relative shrink-0 text-[#443651] text-[length:14px] tracking-[0px] whitespace-nowrap"  style={{ fontVariationSettings: '"opsz" 14' }}>Find a decision in the meeting notes.</p>
                      </div>
                      <div className="content-stretch flex flex-[1_0_0] flex-col items-start justify-end min-h-px relative w-full">
                        <div className="bg-[#fcfaff] border border-[#e0d7ef] border-solid content-stretch flex flex-col items-start p-[20px] relative rounded-[16px] shrink-0 w-[532px]">
                          <div className="content-stretch flex flex-col items-start relative shrink-0 w-full">
                            <p className="[word-break:break-word] face-Consolas leading-[21px] not-italic relative shrink-0 text-[#5c419a] text-[length:14px] tracking-[1.12px] uppercase whitespace-nowrap">AI suggestion</p>
                            <div className="content-stretch flex flex-col h-[46px] items-start pt-[8px] relative shrink-0 w-[490px]">
                              <p role="heading" aria-level={3} data-type className="[word-break:break-word] face-Space_Grotesk font-[700] leading-[37.5px] relative shrink-0 text-[#251b37] text-[30px] tracking-[-0.75px] whitespace-nowrap"><Typed delay={0}>Retire the free tier from February 1.</Typed></p>
                            </div>
                            <div className="content-stretch flex flex-col items-start pt-[12px] relative shrink-0 w-full">
                              <div className="[word-break:break-word] min-h-[48px] leading-[24px] relative shrink-0 text-[length:16px] tracking-[0px] w-full">
                                <p className="face-DM_Sans font-[400] text-[#53465f]" style={{ fontVariationSettings: '"opsz" 14' }}>
                                  Source: Q1 pricing sync · Confluence{" "}
                                  <span className="font-[600] text-[#563b9b]">· AI suggestion, 86% confidence</span>
                                </p>
                              </div>
                            </div>
                            <div className="content-stretch flex flex-col items-start pt-[16px] relative shrink-0 w-full">
                              <div className="border-[#9f82ed] border-l-2 border-solid content-stretch flex flex-col items-start max-w-[590px] pl-[16px] relative shrink-0 w-full">
                                <p className="[word-break:break-word] face-DM_Sans font-[400] leading-[24px] relative shrink-0 text-[#453653] text-[length:16px] tracking-[0px] w-[472px]"  style={{ fontVariationSettings: '"opsz" 14' }}>“We will drop the free tier from Feb 1 so the team can focus on paid plans.”</p>
                              </div>
                            </div>
                            <div className="h-[68px] relative shrink-0 w-full">
                              <div className="absolute bg-[#4732b9] content-stretch flex gap-[10px] h-[48px] items-center justify-center left-0 min-h-[48px] px-[20px] rounded-[8px] top-[20px]">
                                <Link href="/docs/setup" className="[word-break:break-word] face-DM_Sans font-[700] leading-[20px] relative shrink-0 text-[color:white] text-[length:14px] text-center tracking-[0px] whitespace-nowrap"  style={{ fontVariationSettings: '"opsz" 14' }}>Learn how to confirm</Link>
                                <div className="relative shrink-0 size-[17px]">
                                  <img alt="" className="absolute block inset-0 max-w-none size-full" src={imgIcon11} />
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="bg-[#f5dfa9] border border-[#cfc0e4] border-solid col-2 content-stretch flex flex-col items-start justify-self-stretch min-h-[420px] overflow-clip p-[16px] relative rounded-[22px] row-1 self-stretch shrink-0">
                      <div className="content-stretch flex gap-[10px] items-center min-h-[48px] px-[4px] relative rounded-[8px] shrink-0 w-[154.656px]">
                        <div className="bg-[#ffffffcc] grid grid-cols-[_36px] grid-rows-[_36px] relative rounded-[33554400px] shrink-0 size-[36px]">
                          <div className="col-1 justify-self-center relative row-1 self-center shrink-0 size-[18px]">
                            <img alt="" className="absolute block inset-0 max-w-none size-full" src={imgIcon12} />
                          </div>
                        </div>
                        <div className="content-stretch flex flex-col items-start relative shrink-0">
                          <Link href="/docs/ai" data-type className="[word-break:break-word] face-Space_Grotesk font-[700] leading-[25px] relative shrink-0 text-[#30204b] text-[length:20px] tracking-[0px] whitespace-nowrap"><Typed delay={0}>Resolve</Typed></Link>
                        </div>
                        <div className="content-stretch flex flex-[1_0_0] items-start justify-end min-w-px relative">
                          <div className="content-stretch flex flex-col items-start relative shrink-0">
                            <p className="[word-break:break-word] face-Consolas leading-[20px] not-italic relative shrink-0 text-[#30204b] text-[length:14px] tracking-[0px] whitespace-nowrap">02</p>
                          </div>
                        </div>
                      </div>
                      <div className="content-stretch flex flex-col items-start pb-[12px] pt-[4px] px-[4px] relative shrink-0 w-full">
                        <p className="[word-break:break-word] face-DM_Sans font-[400] leading-[22.75px] relative shrink-0 text-[#443651] text-[length:14px] tracking-[0px] w-[147px]"  style={{ fontVariationSettings: '"opsz" 14' }}>Compare policies and agree on an exception.</p>
                      </div>
                      <div className="content-stretch flex flex-[1_0_0] flex-col items-start justify-end min-h-px relative w-full">
                        <div className="h-[192px] overflow-clip relative rounded-[12px] shrink-0 w-full"  style={{ backgroundImage: "url(\"data:image/svg+xml;utf8,<svg viewBox='0 0 154.66 192' xmlns='http://www.w3.org/2000/svg' preserveAspectRatio='none'><rect x='0' y='0' height='100%' width='100%' fill='url(%23grad)' opacity='1'/><defs><radialGradient id='grad' gradientUnits='userSpaceOnUse' cx='0' cy='0' r='10' gradientTransform='matrix(0 -13.576 -10.936 0 77.328 96)'><stop stop-color='rgba(118,88,159,1)' offset='0.006466'/><stop stop-color='rgba(118,88,159,0)' offset='0.0090523'/></radialGradient></defs></svg>\")" }}>
                          <div className="absolute flex h-[108.122px] items-center justify-center left-[22.95px] top-[49.94px] w-[130.372px]">
                            <div className="-rotate-6 flex-none">
                              <div className="bg-[#ffffff8c] border border-[#8069a2] border-solid h-[96px] relative rounded-[12px] w-[121px]" />
                            </div>
                          </div>
                          <div className="absolute flex h-[108.749px] items-center justify-center left-[10.69px] top-[29.63px] w-[136.339px]">
                            <div className="flex-none rotate-6">
                              <div className="bg-[#fcfaff] border border-[#8069a2] border-solid content-stretch drop-shadow-[0px_4px_3px_#0000001a,0px_2px_2px_#0000001a] flex flex-col gap-[8px] h-[96px] items-start justify-center px-[12px] relative rounded-[12px] w-[127px]">
                                <div className="relative shrink-0 size-[23px]">
                                  <img alt="" className="absolute block inset-0 max-w-none size-full" src={imgIcon13} />
                                </div>
                                <div className="bg-[#baa7de] h-[6px] relative rounded-[33554398px] shrink-0 w-[76px]"  />
                                <div className="bg-[#d9ceef] h-[6px] relative rounded-[33554398px] shrink-0 w-[50px]"  />
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="bg-[#d6eee3] border border-[#cfc0e4] border-solid col-3 content-stretch flex flex-col items-start justify-self-stretch min-h-[420px] overflow-clip p-[16px] relative rounded-[22px] row-1 self-stretch shrink-0">
                      <div className="content-stretch flex gap-[10px] items-center min-h-[48px] px-[4px] relative rounded-[8px] shrink-0 w-[154.672px]">
                        <div className="bg-[#ffffffcc] grid grid-cols-[_36px] grid-rows-[_36px] relative rounded-[33554400px] shrink-0 size-[36px]">
                          <div className="col-1 justify-self-center relative row-1 self-center shrink-0 size-[18px]">
                            <img alt="" className="absolute block inset-0 max-w-none size-full" src={imgIcon14} />
                          </div>
                        </div>
                        <div className="content-stretch flex flex-col items-start relative shrink-0">
                          <Link href="/docs/setup" data-type className="[word-break:break-word] face-Space_Grotesk font-[700] leading-[25px] relative shrink-0 text-[#30204b] text-[length:20px] tracking-[0px] whitespace-nowrap"><Typed delay={0}>Connect</Typed></Link>
                        </div>
                        <div className="content-stretch flex flex-col items-start relative shrink-0">
                          <p className="[word-break:break-word] face-Consolas leading-[20px] not-italic relative shrink-0 text-[#30204b] text-[length:14px] tracking-[0px] whitespace-nowrap">03</p>
                        </div>
                      </div>
                      <div className="content-stretch flex flex-col items-start pb-[12px] pt-[4px] px-[4px] relative shrink-0 w-full">
                        <p className="[word-break:break-word] face-DM_Sans font-[400] leading-[22.75px] relative shrink-0 text-[#443651] text-[length:14px] tracking-[0px] w-[146.672px]"  style={{ fontVariationSettings: '"opsz" 14' }}>See who and what the decision affects.</p>
                      </div>
                      <div className="content-stretch flex flex-[1_0_0] flex-col items-start justify-end min-h-px relative w-full">
                        <div className="h-[192px] overflow-clip relative rounded-[12px] shrink-0 w-full"  style={{ backgroundImage: "url(\"data:image/svg+xml;utf8,<svg viewBox='0 0 154.67 192' xmlns='http://www.w3.org/2000/svg' preserveAspectRatio='none'><rect x='0' y='0' height='100%' width='100%' fill='url(%23grad)' opacity='1'/><defs><radialGradient id='grad' gradientUnits='userSpaceOnUse' cx='0' cy='0' r='10' gradientTransform='matrix(0 -13.576 -10.937 0 77.336 96)'><stop stop-color='rgba(118,88,159,1)' offset='0.0064653'/><stop stop-color='rgba(118,88,159,0)' offset='0.0090514'/></radialGradient></defs></svg>\")" }}>
                          <div className="absolute flex h-[108.122px] items-center justify-center left-[22.96px] top-[49.94px] w-[130.372px]">
                            <div className="-rotate-6 flex-none">
                              <div className="bg-[#ffffff8c] border border-[#8069a2] border-solid h-[96px] relative rounded-[12px] w-[121px]" />
                            </div>
                          </div>
                          <div className="absolute flex h-[108.749px] items-center justify-center left-[10.7px] top-[29.63px] w-[136.339px]">
                            <div className="flex-none rotate-6">
                              <div className="bg-[#fcfaff] border border-[#8069a2] border-solid content-stretch drop-shadow-[0px_4px_3px_#0000001a,0px_2px_2px_#0000001a] flex flex-col gap-[8px] h-[96px] items-start justify-center px-[12px] relative rounded-[12px] w-[127px]">
                                <div className="relative shrink-0 size-[23px]">
                                  <img alt="" className="absolute block inset-0 max-w-none size-full" src={imgIcon15} />
                                </div>
                                <div className="bg-[#baa7de] h-[6px] relative rounded-[33554398px] shrink-0 w-[76px]"  />
                                <div className="bg-[#d9ceef] h-[6px] relative rounded-[33554398px] shrink-0 w-[50px]"  />
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="bg-[#e2e5ff] border border-[#cfc0e4] border-solid col-4 content-stretch flex flex-col items-start justify-self-stretch min-h-[420px] overflow-clip p-[16px] relative rounded-[22px] row-1 self-stretch shrink-0">
                      <div className="content-stretch flex gap-[10px] items-center min-h-[48px] px-[4px] relative rounded-[8px] shrink-0 w-[154.672px]">
                        <div className="bg-[#ffffffcc] grid grid-cols-[_36px] grid-rows-[_36px] relative rounded-[33554400px] shrink-0 size-[36px]">
                          <div className="col-1 justify-self-center relative row-1 self-center shrink-0 size-[18px]">
                            <img alt="" className="absolute block inset-0 max-w-none size-full" src={imgIcon16} />
                          </div>
                        </div>
                        <div className="content-stretch flex flex-col items-start relative shrink-0">
                          <Link href="/docs/rovo" data-type className="[word-break:break-word] face-Space_Grotesk font-[700] leading-[25px] relative shrink-0 text-[#30204b] text-[length:20px] tracking-[0px] w-[75.266px]"><Typed delay={0}>Ask Rovo</Typed></Link>
                        </div>
                        <div className="content-stretch flex flex-col items-start relative shrink-0">
                          <p className="[word-break:break-word] face-Consolas leading-[20px] not-italic relative shrink-0 text-[#30204b] text-[length:14px] tracking-[0px] whitespace-nowrap">04</p>
                        </div>
                      </div>
                      <div className="content-stretch flex flex-col items-start pb-[12px] pt-[4px] px-[4px] relative shrink-0 w-full">
                        <p className="[word-break:break-word] face-DM_Sans font-[400] leading-[22.75px] relative shrink-0 text-[#443651] text-[length:14px] tracking-[0px] w-[146.672px]"  style={{ fontVariationSettings: '"opsz" 14' }}>Get the rationale with a link to the source.</p>
                      </div>
                      <div className="content-stretch flex flex-[1_0_0] flex-col items-start justify-end min-h-px relative w-full">
                        <div className="h-[192px] overflow-clip relative rounded-[12px] shrink-0 w-full"  style={{ backgroundImage: "url(\"data:image/svg+xml;utf8,<svg viewBox='0 0 154.67 192' xmlns='http://www.w3.org/2000/svg' preserveAspectRatio='none'><rect x='0' y='0' height='100%' width='100%' fill='url(%23grad)' opacity='1'/><defs><radialGradient id='grad' gradientUnits='userSpaceOnUse' cx='0' cy='0' r='10' gradientTransform='matrix(0 -13.576 -10.937 0 77.336 96)'><stop stop-color='rgba(118,88,159,1)' offset='0.0064653'/><stop stop-color='rgba(118,88,159,0)' offset='0.0090514'/></radialGradient></defs></svg>\")" }}>
                          <div className="absolute flex h-[108.122px] items-center justify-center left-[22.96px] top-[49.94px] w-[130.372px]">
                            <div className="-rotate-6 flex-none">
                              <div className="bg-[#ffffff8c] border border-[#8069a2] border-solid h-[96px] relative rounded-[12px] w-[121px]" />
                            </div>
                          </div>
                          <div className="absolute flex h-[108.749px] items-center justify-center left-[10.7px] top-[29.63px] w-[136.339px]">
                            <div className="flex-none rotate-6">
                              <div className="bg-[#fcfaff] border border-[#8069a2] border-solid content-stretch drop-shadow-[0px_4px_3px_#0000001a,0px_2px_2px_#0000001a] flex flex-col gap-[8px] h-[96px] items-start justify-center px-[12px] relative rounded-[12px] w-[127px]">
                                <div className="relative shrink-0 size-[23px]">
                                  <img alt="" className="absolute block inset-0 max-w-none size-full" src={imgIcon17} />
                                </div>
                                <div className="bg-[#baa7de] h-[6px] relative rounded-[33554398px] shrink-0 w-[76px]"  />
                                <div className="bg-[#d9ceef] h-[6px] relative rounded-[33554398px] shrink-0 w-[50px]"  />
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <div className="content-stretch flex flex-col h-[40px] items-start pt-[20px] relative shrink-0 w-[1168px]">
                <p className="[word-break:break-word] face-DM_Sans font-[400] leading-[20px] relative shrink-0 text-[#504263] text-[length:14px] tracking-[0px] whitespace-nowrap"  style={{ fontVariationSettings: '"opsz" 14' }}>The preview above runs in this tab and doesn’t connect to an Atlassian workspace. Launch video not yet published.</p>
              </div>
            </div>
          </div>
          <div className="content-stretch flex flex-col items-start max-w-[1360px] px-[56px] py-[76px] relative shrink-0 w-full">
            <div data-reveal className="bg-[#eee7fc] border border-[#dfd4f4] border-solid h-[307px] overflow-clip relative rounded-[16px] shrink-0 w-full">
              <div className="absolute h-[305px] left-[583px] opacity-45 top-0 w-[583px]"  style={{ backgroundImage: "url(\"data:image/svg+xml;utf8,<svg viewBox='0 0 583 305' xmlns='http://www.w3.org/2000/svg' preserveAspectRatio='none'><rect x='0' y='0' height='100%' width='100%' fill='url(%23grad)' opacity='1'/><defs><radialGradient id='grad' gradientUnits='userSpaceOnUse' cx='0' cy='0' r='10' gradientTransform='matrix(0 -21.567 -41.224 0 291.5 152.5)'><stop stop-color='rgba(153,130,209,1)' offset='0.0017153'/><stop stop-color='rgba(153,130,209,0)' offset='0.0024014'/></radialGradient></defs></svg>\")" }} />
              <p className="[word-break:break-word] absolute face-Consolas leading-[21px] left-[40px] not-italic text-[#563aa4] text-[length:14px] top-[40px] tracking-[1.12px] uppercase whitespace-nowrap">03 / Get started</p>
              <p role="heading" aria-level={2} data-type className="[word-break:break-word] absolute face-Space_Grotesk font-[700] leading-[56px] left-[40px] text-[#261d35] text-[56px] top-[69px] tracking-[-3.64px] whitespace-nowrap"><Typed delay={0}>Give your team a decision memory.</Typed></p>
              <p className="[word-break:break-word] absolute face-DM_Sans font-[400] leading-[26px] left-[40px] text-[#4b405e] text-[length:16px] top-[141px] tracking-[0px] w-[590px]"  style={{ fontVariationSettings: '"opsz" 14' }}>See how to choose which spaces to scan, confirm your first decision, and ask Rovo why it was made.</p>
              <div className="absolute bg-[#4732b9] content-stretch flex gap-[10px] h-[48px] items-center justify-center left-[40px] min-h-[48px] px-[20px] rounded-[8px] top-[217px]">
                <Link href="/docs/setup" className="[word-break:break-word] face-DM_Sans font-[700] leading-[20px] relative shrink-0 text-[color:white] text-[length:14px] tracking-[0px] whitespace-nowrap"  style={{ fontVariationSettings: '"opsz" 14' }}>Read the setup guide</Link>
                <div className="relative shrink-0 size-[17px]">
                  <img alt="" className="absolute block inset-0 max-w-none size-full" src={imgIcon18} />
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="border-[#e1d9ef] border-solid border-t content-stretch flex flex-col items-start relative shrink-0 w-full">
          <div data-reveal className="content-stretch flex items-center justify-between max-w-[1360px] px-[56px] py-[28px] relative shrink-0 w-[1280px]">
            <div className="content-stretch flex flex-col items-start relative shrink-0 w-[149.578px]">
              <div className="h-[46px] relative shrink-0 w-full">
                <div className="absolute left-0 size-[34px] top-[5px]">
                  <img alt="" className="absolute block inset-0 max-w-none size-full" src={imgImage1} />
                </div>
                <Link href="/" className="[word-break:break-word] absolute face-Space_Grotesk font-[700] leading-[37.5px] left-[44px] text-[#261d35] text-[25px] top-[3.25px] tracking-[-1.75px] whitespace-nowrap">Qeelnote</Link>
                <p className="[word-break:break-word] absolute face-Space_Grotesk font-[700] leading-[37.5px] left-[140.08px] text-[#553ac5] text-[25px] top-[3.25px] tracking-[-1.75px] whitespace-nowrap">.</p>
              </div>
              <div className="content-stretch flex flex-col h-[24px] items-start pt-[4px] relative shrink-0 w-[149.578px]">
                <p className="[word-break:break-word] face-DM_Sans font-[400] leading-[20px] relative shrink-0 text-[#544965] text-[length:14px] tracking-[0px] whitespace-nowrap"  style={{ fontVariationSettings: '"opsz" 14' }}>Wise teams remember.</p>
              </div>
            </div>
            <div className="content-stretch flex gap-[20px] items-start relative shrink-0">
              <div className="content-stretch flex items-center min-h-[44px] relative self-stretch shrink-0">
                <Link href="/docs/setup" className="[word-break:break-word] face-DM_Sans font-[600] leading-[20px] relative shrink-0 text-[#4c405e] text-[length:14px] tracking-[0px] whitespace-nowrap"  style={{ fontVariationSettings: '"opsz" 14' }}>Setup</Link>
              </div>
              <div className="content-stretch flex items-center min-h-[44px] relative self-stretch shrink-0">
                <Link href="/docs/rovo" className="[word-break:break-word] face-DM_Sans font-[600] leading-[20px] relative shrink-0 text-[#4c405e] text-[length:14px] tracking-[0px] whitespace-nowrap"  style={{ fontVariationSettings: '"opsz" 14' }}>Ask Qeelnote</Link>
              </div>
              <div className="content-stretch flex items-center min-h-[44px] relative self-stretch shrink-0">
                <p className="[word-break:break-word] face-DM_Sans font-[600] leading-[20px] relative shrink-0 text-[#4c405e] text-[length:14px] tracking-[0px] whitespace-nowrap"  style={{ fontVariationSettings: '"opsz" 14' }}><Link href="/docs/ai">{`AI & trust`}</Link></p>
              </div>
              <div className="content-stretch flex items-center min-h-[44px] relative self-stretch shrink-0">
                <p className="[word-break:break-word] face-DM_Sans font-[600] leading-[20px] relative shrink-0 text-[#4c405e] text-[length:14px] tracking-[0px] whitespace-nowrap"  style={{ fontVariationSettings: '"opsz" 14' }}><Link href="/privacy">Privacy</Link></p>
              </div>
              <div className="content-stretch flex items-center min-h-[44px] relative self-stretch shrink-0">
                <p className="[word-break:break-word] face-DM_Sans font-[600] leading-[20px] relative shrink-0 text-[#4c405e] text-[length:14px] tracking-[0px] whitespace-nowrap"  style={{ fontVariationSettings: '"opsz" 14' }}><Link href="/terms">Terms</Link></p>
              </div>
              <div className="content-stretch flex items-center min-h-[44px] relative self-stretch shrink-0">
                <p className="[word-break:break-word] face-DM_Sans font-[600] leading-[20px] relative shrink-0 text-[#4c405e] text-[length:14px] tracking-[0px] whitespace-nowrap"  style={{ fontVariationSettings: '"opsz" 14' }}><Link href="/support">Support</Link></p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
function DemoVideo(){
 const src=process.env.NEXT_PUBLIC_DEMO_EMBED_URL
 return src?<iframe title="Qeelnote walkthrough" src={src} loading="lazy" allowFullScreen className="w-full max-w-[680px] aspect-video rounded-xl"/>:null
}
