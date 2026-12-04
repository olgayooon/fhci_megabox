/* eslint-disable @next/next/no-img-element */

const asset = (name: string) => `/assets/home/${name}.svg`;

/**
 * Screen 1 — 홈 (Figma node 10:2).
 * Reproduced 1:1 from the Figma design-to-code output; coordinates are kept
 * as absolute pixel values to preserve pixel fidelity with the source design.
 * `data-node-id` attributes mirror the Figma node ids and double as stable
 * element identifiers for interaction logging.
 */
export default function HomeScreen() {
  return (
    <div
      className="relative w-[390px] bg-white pb-[110px]"
      style={{ minHeight: 1252 }}
      data-node-id="10:2"
      data-name="Screen 1 - 홈"
    >
      {/* Status bar */}
      <div className="absolute left-0 top-0 h-[47px] w-[390px]" data-node-id="10:3" data-name="Status Bar">
        <p className="absolute left-[43.47px] top-[15.67px] whitespace-nowrap text-[17.727px] font-bold text-black">
          11:33
        </p>
        <div className="absolute left-[285.32px] top-[26.59px] h-[5.909px] w-[4.221px] rounded-[0.844px] bg-black" />
        <div className="absolute left-[291.66px] top-[23.21px] h-[9.286px] w-[4.221px] rounded-[0.844px] bg-black" />
        <div className="absolute left-[297.99px] top-[19.84px] h-[12.662px] w-[4.221px] rounded-[0.844px] bg-black/30" />
        <div className="absolute left-[304.32px] top-[16.46px] h-[16.039px] w-[4.221px] rounded-[0.844px] bg-black/30" />
        <div className="absolute left-[317.79px] top-[28.7px] h-[1.24px] w-[5.97px]">
          <div className="absolute inset-[-85.1%_-17.68%]">
            <img alt="" className="block size-full max-w-none" src={asset("vector")} />
          </div>
        </div>
        <div className="absolute left-[315.11px] top-[24.9px] h-[2.35px] w-[11.34px]">
          <div className="absolute inset-[-44.9%_-9.31%]">
            <img alt="" className="block size-full max-w-none" src={asset("vector1")} />
          </div>
        </div>
        <div className="absolute left-[312.42px] top-[21.1px] h-[3.46px] w-[16.71px]">
          <div className="absolute inset-[-30.5%_-6.31%]">
            <img alt="" className="block size-full max-w-none" src={asset("vector2")} />
          </div>
        </div>
        <div className="absolute left-[318.88px] top-[30.18px] size-[3.799px]">
          <img alt="" className="absolute inset-0 block size-full" src={asset("ellipse")} />
        </div>
        <div className="absolute left-[336.4px] top-[19.42px] h-[13.506px] w-[25.325px] rounded-[5.909px] bg-[#34c759]" />
        <p className="absolute left-[349.06px] top-[19.17px] -translate-x-1/2 whitespace-nowrap text-center text-[11.818px] font-bold text-black">
          25
        </p>
        <div className="absolute left-[362.99px] top-[23.21px] h-[5.909px] w-[1.688px] rounded-[0.844px] bg-[#9a9a9a]" />
      </div>

      {/* MEGABOX logo */}
      <div className="absolute left-[30.81px] top-[63.31px] h-[23.214px] w-[15.195px] rounded-[2.11px] border-[0.844px] border-solid border-[#b9a4f2] bg-[#5a12d4]" />
      <p className="absolute left-[38.41px] top-[65.13px] -translate-x-1/2 whitespace-nowrap text-center text-[16.883px] font-bold text-white">M</p>
      <div className="absolute left-[47.99px] top-[63.31px] h-[23.214px] w-[15.195px] rounded-[2.11px] border-[0.844px] border-solid border-[#b9a4f2] bg-[#5a12d4]" />
      <p className="absolute left-[55.59px] top-[65.13px] -translate-x-1/2 whitespace-nowrap text-center text-[16.883px] font-bold text-white">E</p>
      <div className="absolute left-[65.17px] top-[63.31px] h-[23.214px] w-[15.195px] rounded-[2.11px] border-[0.844px] border-solid border-[#b9a4f2] bg-[#5a12d4]" />
      <p className="absolute left-[72.77px] top-[65.13px] -translate-x-1/2 whitespace-nowrap text-center text-[16.883px] font-bold text-white">G</p>
      <div className="absolute left-[82.35px] top-[63.31px] h-[23.214px] w-[15.195px] rounded-[2.11px] border-[0.844px] border-solid border-[#b9a4f2] bg-[#5a12d4]" />
      <p className="absolute left-[89.94px] top-[65.13px] -translate-x-1/2 whitespace-nowrap text-center text-[16.883px] font-bold text-white">A</p>
      <div className="absolute left-[99.53px] top-[63.31px] h-[23.214px] w-[15.195px] rounded-[2.11px] border-[0.844px] border-solid border-[#b9a4f2] bg-[#5a12d4]" />
      <p className="absolute left-[107.12px] top-[65.13px] -translate-x-1/2 whitespace-nowrap text-center text-[16.883px] font-bold text-white">B</p>
      <div className="absolute left-[116.7px] top-[63.31px] h-[23.214px] w-[15.195px] rounded-[2.11px] border-[0.844px] border-solid border-[#b9a4f2] bg-[#5a12d4]" />
      <p className="absolute left-[124.3px] top-[65.13px] -translate-x-1/2 whitespace-nowrap text-center text-[16.883px] font-bold text-white">O</p>
      <div className="absolute left-[133.88px] top-[63.31px] h-[23.214px] w-[15.195px] rounded-[2.11px] border-[0.844px] border-solid border-[#b9a4f2] bg-[#5a12d4]" />
      <p className="absolute left-[141.48px] top-[65.13px] -translate-x-1/2 whitespace-nowrap text-center text-[16.883px] font-bold text-white">X</p>

      <div className="absolute left-[9.71px] top-[73.02px] size-[14.351px]">
        <div className="absolute inset-[0_6.7%]">
          <img alt="" className="block size-full max-w-none" src={asset("star")} />
        </div>
      </div>
      <div className="absolute left-[152.79px] top-[81.46px] size-[16.883px]">
        <div className="absolute inset-[0_6.7%]">
          <img alt="" className="block size-full max-w-none" src={asset("star1")} />
        </div>
      </div>
      <div className="absolute left-[148.99px] top-[57.82px] size-[9.286px]">
        <div className="absolute inset-[0_6.7%]">
          <img alt="" className="block size-full max-w-none" src={asset("star2")} />
        </div>
      </div>

      {/* Ticket icon (menu) */}
      <div className="absolute left-[306.43px] top-[66.69px] h-[16.883px] w-[23.636px] rounded-[2.532px] border-[1.435px] border-solid border-[#111]" />
      <div className="absolute left-[314.03px] top-[72.6px] h-[5.06px] w-0">
        <div className="absolute inset-[-12.51%_-0.63px]">
          <img alt="" className="block size-full max-w-none" src={asset("vector3")} />
        </div>
      </div>
      <div className="absolute left-[318.67px] top-[72.6px] h-[5.06px] w-0">
        <div className="absolute inset-[-12.51%_-0.63px]">
          <img alt="" className="block size-full max-w-none" src={asset("vector3")} />
        </div>
      </div>
      <div className="absolute left-[323.31px] top-[72.6px] h-[5.06px] w-0">
        <div className="absolute inset-[-12.51%_-0.63px]">
          <img alt="" className="block size-full max-w-none" src={asset("vector3")} />
        </div>
      </div>
      <div className="absolute left-[349.48px] top-[67.53px] h-0 w-[21.1px]">
        <div className="absolute inset-[-0.72px_-3.4%]">
          <img alt="" className="block size-full max-w-none" src={asset("vector4")} />
        </div>
      </div>
      <div className="absolute left-[349.48px] top-[74.71px] h-0 w-[21.1px]">
        <div className="absolute inset-[-0.72px_-3.4%]">
          <img alt="" className="block size-full max-w-none" src={asset("vector4")} />
        </div>
      </div>
      <div className="absolute left-[349.48px] top-[82.31px] h-0 w-[21.1px]">
        <div className="absolute inset-[-0.72px_-3.4%]">
          <img alt="" className="block size-full max-w-none" src={asset("vector4")} />
        </div>
      </div>
      <div className="absolute left-[370.58px] top-[59.51px] size-[5.065px]">
        <img alt="" className="absolute inset-0 block size-full" src={asset("ellipse1")} />
      </div>

      {/* Top nav tabs */}
      <p className="absolute left-[26.17px] top-[115.01px] whitespace-nowrap text-[16.039px] font-bold text-[#111]" data-node-id="10:41">홈</p>
      <p className="absolute left-[68.38px] top-[115.01px] whitespace-nowrap text-[16.039px] font-medium text-[#8e8e93]" data-node-id="10:42">이벤트</p>
      <p className="absolute left-[133.38px] top-[115.01px] whitespace-nowrap text-[16.039px] font-medium text-[#8e8e93]" data-node-id="10:43">스토어</p>
      <p className="absolute left-[198.38px] top-[115.01px] whitespace-nowrap text-[16.039px] font-medium text-[#8e8e93]" data-node-id="10:44">김*윤님의선호극장</p>
      <div className="absolute left-0 top-[146.88px] h-[0.844px] w-[390px] bg-[#e6e6e9]" />

      {/* AD banner */}
      <div className="absolute left-0 top-[148.15px] h-[162.5px] w-[390px] bg-gradient-to-b from-[#0a3f94] to-[#1f7acb]" data-node-id="10:46" data-name="AD banner" />
      <div className="absolute left-[249.03px] top-[216.95px] h-[16.883px] w-[12.662px] rounded-[0.844px] bg-[#c9472b]" />
      <div className="absolute left-[262.95px] top-[216.95px] h-[16.883px] w-[12.662px] rounded-[0.844px] bg-[#2e5b8c]" />
      <div className="absolute left-[276.88px] top-[216.95px] h-[16.883px] w-[12.662px] rounded-[0.844px] bg-[#d9a441]" />
      <div className="absolute left-[290.81px] top-[216.95px] h-[16.883px] w-[12.662px] rounded-[0.844px] bg-[#b33a2f]" />
      <div className="absolute left-[304.74px] top-[216.95px] h-[16.883px] w-[12.662px] rounded-[0.844px] bg-[#3f7d4c]" />
      <div className="absolute left-[318.67px] top-[216.95px] h-[16.883px] w-[12.662px] rounded-[0.844px] bg-[#c9472b]" />
      <div className="absolute left-[253.25px] top-[234.68px] h-[13.506px] w-[12.662px] rounded-[0.844px] bg-[#e0e0e0]" />
      <div className="absolute left-[267.18px] top-[234.68px] h-[13.506px] w-[12.662px] rounded-[0.844px] bg-[#2e5b8c]" />
      <div className="absolute left-[281.1px] top-[234.68px] h-[13.506px] w-[12.662px] rounded-[0.844px] bg-[#b33a2f]" />
      <div className="absolute left-[295.03px] top-[234.68px] h-[13.506px] w-[12.662px] rounded-[0.844px] bg-[#d9a441]" />
      <div className="absolute left-[308.96px] top-[234.68px] h-[13.506px] w-[12.662px] rounded-[0.844px] bg-[#3f7d4c]" />
      <div className="absolute left-[245.65px] top-[249.87px] h-[10.97px] w-[100.45px]">
        <img alt="" className="absolute inset-0 block size-full" src={asset("vector5")} />
      </div>
      <div className="absolute left-0 top-[288.7px] h-[21.95px] w-[390px]">
        <img alt="" className="absolute inset-0 block size-full" src={asset("vector6")} />
      </div>
      <p className="absolute left-[18.99px] top-[178.4px] whitespace-nowrap text-[15.195px] text-white">
        변화의 파도를 뚫고 나아가는
      </p>
      <div className="absolute left-[18.99px] top-[209.96px] whitespace-nowrap text-[24.481px] font-bold leading-[0] text-white">
        <p className="mb-0 leading-[33.766px]">대한민국의 내일과</p>
        <p className="leading-[33.766px]">동행합니다</p>
      </div>
      <div className="absolute left-[367.21px] top-[151.1px] h-[11.818px] w-[22.792px] bg-black/35" />
      <p className="absolute left-[378.6px] top-[151.51px] -translate-x-1/2 whitespace-nowrap text-center text-[9.286px] font-medium text-white">AD</p>
      <div className="absolute left-[348.64px] top-[283.64px] h-[16.461px] w-[33.344px] rounded-[2.532px] bg-black/45" />
      <p className="absolute left-[365.1px] top-[285.08px] -translate-x-1/2 whitespace-nowrap text-center text-[11.818px] text-white">2 | 6</p>

      {/* Filter chips */}
      <div className="absolute left-[18.15px] top-[334.71px] h-[29.545px] w-[69.221px] rounded-[5.909px] bg-[#3c3c3e]" />
      <p className="absolute left-[52.76px] top-[340.98px] -translate-x-1/2 whitespace-nowrap text-center text-[14.351px] font-medium text-white">무비차트</p>
      <div className="absolute left-[93.7px] top-[334.71px] h-[29.545px] w-[68.799px] rounded-[5.909px] bg-[#f1f1f4]" />
      <p className="absolute left-[127.89px] top-[340.98px] -translate-x-1/2 whitespace-nowrap text-center text-[14.351px] text-[#444]">상영예정</p>
      <div className="absolute left-[168.83px] top-[334.71px] h-[29.545px] w-[91.591px] rounded-[5.909px] bg-[#f1f1f4]" />
      <p className="absolute left-[214.42px] top-[340.98px] -translate-x-1/2 whitespace-nowrap text-center text-[14.351px] text-[#444]">MEGA ONLY</p>
      <div className="absolute left-[251.14px] top-[339.35px] size-[5.065px]">
        <img alt="" className="absolute inset-0 block size-full" src={asset("ellipse1")} />
      </div>
      <div className="absolute left-[266.75px] top-[334.71px] h-[29.545px] w-[44.74px] rounded-[5.909px] bg-[#f1f1f4]" />
      <p className="absolute left-[289.12px] top-[340.98px] -translate-x-1/2 whitespace-nowrap text-center text-[14.351px] text-[#444]">필소</p>
      <div className="absolute left-[317.4px] top-[334.71px] h-[29.545px] w-[18.149px] rounded-l-[5.909px] bg-[#f1f1f4]" />
      <div className="absolute left-[342.52px] top-[334.92px] size-[29.123px]">
        <img alt="" className="absolute inset-0 block size-full" src={asset("ellipse2")} />
      </div>
      <div className="absolute left-[354.55px] top-[343.99px] h-[10.97px] w-[5.91px]">
        <div className="absolute inset-[-6.54%_-12.14%]">
          <img alt="" className="block size-full max-w-none" src={asset("vector7")} />
        </div>
      </div>

      {/* Movie cards */}
      <div className="absolute left-[18.15px] top-[380.71px] h-[213.993px] w-[149.838px] rounded-[10.13px] bg-gradient-to-b from-[#2f6b3e] to-[#0b2415]" data-node-id="10:78" data-name="Poster 어벤져스: 둠스데이" />
      <p className="absolute left-[35.03px] top-[386.81px] -translate-x-1/2 whitespace-nowrap text-center text-[33.766px] font-bold text-white">1</p>
      <p className="absolute left-[47.69px] top-[390.21px] whitespace-nowrap text-[16.039px] text-white">55.5%</p>
      <p className="absolute left-[92.86px] top-[476.33px] -translate-x-1/2 whitespace-nowrap text-center text-[29.545px] font-bold text-white/90">어벤져스</p>
      <div className="absolute left-[29.55px] top-[528.86px] h-[11.818px] w-[37.143px] rounded-[1.688px] bg-black/45" />
      <p className="absolute left-[48.12px] top-[530.27px] -translate-x-1/2 whitespace-nowrap text-center text-[7.175px] font-medium text-white">MEGA MX4D</p>
      <div className="absolute left-[29.55px] top-[543.21px] h-[11.818px] w-[41.364px] rounded-[1.688px] bg-black/45" />
      <p className="absolute left-[50.23px] top-[544.62px] -translate-x-1/2 whitespace-nowrap text-center text-[7.175px] font-medium text-white">Dolby Cinema</p>
      <div className="absolute left-[29.55px] top-[558.41px] h-[11.818px] w-[38.831px] rounded-[1.688px] bg-black/45" />
      <p className="absolute left-[48.96px] top-[559.82px] -translate-x-1/2 whitespace-nowrap text-center text-[7.175px] font-medium text-white">Dolby Atmos</p>
      <div className="absolute left-[29.55px] top-[571.49px] h-[11.818px] w-[53.182px] rounded-[1.688px] bg-black/45" />
      <p className="absolute left-[56.14px] top-[572.9px] -translate-x-1/2 whitespace-nowrap text-center text-[7.175px] font-medium text-white">Dolby VISION+ATMOS</p>
      <div className="absolute left-[142.66px] top-[567.69px] h-[18.994px] w-[16.883px] rounded-[2.11px] bg-[#f2a81d]" />
      <p className="absolute left-[151.1px] top-[569.4px] -translate-x-1/2 whitespace-nowrap text-center text-[13.506px] font-bold text-white">12</p>
      <div className="absolute left-[18.15px] top-[604.84px] h-[29.545px] w-[149.838px] rounded-[5.909px] border-[1.266px] border-solid border-[#6519dc] bg-white" />
      <p className="absolute left-[92.86px] top-[610.61px] -translate-x-1/2 whitespace-nowrap text-center text-[15.195px] text-[#6519dc]">바로예매</p>
      <p className="absolute left-[18.15px] top-[645.99px] whitespace-nowrap text-[16.039px] text-[#111]" data-node-id="10:94">어벤져스: 둠스데이</p>
      <p className="absolute left-[18.15px] top-[671.7px] whitespace-nowrap text-[11.818px] text-[#9a9aa0]">누적관객수 0 · D-12</p>

      <div className="absolute left-[180.23px] top-[380.71px] h-[213.993px] w-[149.838px] rounded-[10.13px] bg-gradient-to-b from-[#e4ac48] to-[#6e400f]" data-node-id="10:96" data-name="Poster 듄: 파트 3" />
      <p className="absolute left-[197.11px] top-[386.81px] -translate-x-1/2 whitespace-nowrap text-center text-[33.766px] font-bold text-white">2</p>
      <p className="absolute left-[209.77px] top-[390.21px] whitespace-nowrap text-[16.039px] text-white">15.2%</p>
      <p className="absolute left-[254.94px] top-[477.83px] -translate-x-1/2 whitespace-nowrap text-center text-[27.013px] font-bold text-white/90">듄</p>
      <div className="absolute left-[191.62px] top-[528.86px] h-[11.818px] w-[37.143px] rounded-[1.688px] bg-black/45" />
      <p className="absolute left-[210.19px] top-[530.27px] -translate-x-1/2 whitespace-nowrap text-center text-[7.175px] font-medium text-white">MEGA MX4D</p>
      <div className="absolute left-[191.62px] top-[543.21px] h-[11.818px] w-[41.364px] rounded-[1.688px] bg-black/45" />
      <p className="absolute left-[212.31px] top-[544.62px] -translate-x-1/2 whitespace-nowrap text-center text-[7.175px] font-medium text-white">Dolby Cinema</p>
      <div className="absolute left-[191.62px] top-[558.41px] h-[11.818px] w-[38.831px] rounded-[1.688px] bg-black/45" />
      <p className="absolute left-[211.04px] top-[559.82px] -translate-x-1/2 whitespace-nowrap text-center text-[7.175px] font-medium text-white">Dolby Atmos</p>
      <div className="absolute left-[191.62px] top-[571.49px] h-[11.818px] w-[53.182px] rounded-[1.688px] bg-black/45" />
      <p className="absolute left-[218.21px] top-[572.9px] -translate-x-1/2 whitespace-nowrap text-center text-[7.175px] font-medium text-white">Dolby VISION+ATMOS</p>
      <div className="absolute left-[304.74px] top-[567.69px] h-[18.994px] w-[16.883px] rounded-[2.11px] bg-[#f2a81d]" />
      <p className="absolute left-[313.18px] top-[569.4px] -translate-x-1/2 whitespace-nowrap text-center text-[13.506px] font-bold text-white">12</p>
      <div className="absolute left-[180.23px] top-[604.84px] h-[29.545px] w-[149.838px] rounded-[5.909px] border-[1.266px] border-solid border-[#6519dc] bg-white" />
      <p className="absolute left-[254.94px] top-[610.61px] -translate-x-1/2 whitespace-nowrap text-center text-[15.195px] text-[#6519dc]">바로예매</p>
      <p className="absolute left-[180.23px] top-[645.99px] whitespace-nowrap text-[16.039px] text-[#111]" data-node-id="10:112">듄: 파트 3</p>
      <p className="absolute left-[180.23px] top-[671.7px] whitespace-nowrap text-[11.818px] text-[#9a9aa0]">누적관객수 0 · D-12</p>

      <div className="absolute left-[341.88px] top-[380.71px] h-[213.993px] w-[149.838px] rounded-[10.13px] bg-gradient-to-b from-[#e8e49a] to-[#c9c27a]" />
      <div className="absolute left-[341.88px] top-[604.84px] h-[29.545px] w-[149.838px] rounded-[5.909px] border-[1.266px] border-solid border-[#6519dc] bg-white" />
      <p className="absolute left-[342.73px] top-[645.99px] whitespace-nowrap text-[16.039px] text-[#111]" data-node-id="10:116">천년여우</p>
      <p className="absolute left-[342.73px] top-[671.7px] whitespace-nowrap text-[11.818px] text-[#9a9aa0]">천년의 사랑</p>

      {/* My menu */}
      <p className="absolute left-[18.15px] top-[871.83px] whitespace-nowrap text-[20.26px] font-bold text-[#111]">지금 주목해야 할 상품</p>

      <div className="absolute left-[18.15px] top-[724.71px] size-[67.532px]">
        <img alt="" className="absolute inset-0 block size-full" src={asset("ellipse3")} />
      </div>
      <p className="absolute left-[51.92px] top-[801.05px] -translate-x-1/2 whitespace-nowrap text-center text-[14.351px] text-[#222]">마이메뉴</p>
      <div className="absolute left-[42.21px] top-[740.32px] size-[19.416px]">
        <img alt="" className="absolute inset-0 block size-full" src={asset("ellipse4")} />
      </div>
      <div className="absolute left-[37.56px] top-[758.05px] h-[19.416px] w-[28.701px] rounded-b-[3.377px] rounded-t-[14.351px] bg-[#a67bf5]" />
      <p className="absolute left-[51.92px] top-[762.6px] -translate-x-1/2 whitespace-nowrap text-center text-[10.13px] font-bold text-white">MY</p>

      <div className="absolute left-[113.54px] top-[724.71px] size-[67.532px]">
        <img alt="" className="absolute inset-0 block size-full" src={asset("ellipse3")} />
      </div>
      <p className="absolute left-[147.31px] top-[801.05px] -translate-x-1/2 whitespace-nowrap text-center text-[14.351px] text-[#222]">메가굿즈샵</p>
      <div className="absolute left-[140.55px] top-[747.5px] h-[6.75px] w-[13.51px]">
        <div className="absolute inset-[-18.76%_-9.37%]">
          <img alt="" className="block size-full max-w-none" src={asset("vector8")} />
        </div>
      </div>
      <div
        className="absolute left-[133.8px] top-[754.25px] h-[21.948px] w-[27.013px] rounded-[4.221px]"
        style={{ backgroundImage: "linear-gradient(140.91deg, rgb(75,182,247) 0%, rgb(42,141,232) 71.429%)" }}
      />

      <div className="absolute left-[208.93px] top-[724.71px] size-[67.532px]">
        <img alt="" className="absolute inset-0 block size-full" src={asset("ellipse3")} />
      </div>
      <p className="absolute left-[242.69px] top-[801.05px] -translate-x-1/2 whitespace-nowrap text-center text-[14.351px] text-[#222]">클럽멤버십</p>
      <div className="absolute left-[223.28px] top-[747.5px] h-[24.481px] w-[38.831px] rounded-[3.377px] bg-gradient-to-r from-[#2bd6e8] to-[#19b4d2]" />
      <p className="absolute left-[242.69px] top-[752.24px] -translate-x-1/2 whitespace-nowrap text-center text-[12.662px] font-bold text-white">CLUB</p>

      <div className="absolute left-[304.32px] top-[724.71px] size-[67.532px]">
        <img alt="" className="absolute inset-0 block size-full" src={asset("ellipse3")} />
      </div>
      <p className="absolute left-[338.08px] top-[801.05px] -translate-x-1/2 whitespace-nowrap text-center text-[14.351px] text-[#222]">쿠폰</p>
      <div className="absolute left-[322.05px] top-[745.81px] h-[27.857px] w-[32.078px] rounded-[3.377px] bg-[#b9b9bd]" />
      <div className="absolute left-[329.43px] top-[750.67px] size-[2.11px]">
        <img alt="" className="absolute inset-0 block size-full" src={asset("ellipse5")} />
      </div>
      <div className="absolute left-[329.43px] top-[755.73px] size-[2.11px]">
        <img alt="" className="absolute inset-0 block size-full" src={asset("ellipse5")} />
      </div>
      <div className="absolute left-[329.43px] top-[760.8px] size-[2.11px]">
        <img alt="" className="absolute inset-0 block size-full" src={asset("ellipse5")} />
      </div>
      <div className="absolute left-[329.43px] top-[765.86px] size-[2.11px]">
        <img alt="" className="absolute inset-0 block size-full" src={asset("ellipse5")} />
      </div>
      <p className="absolute left-[342.31px] top-[749.16px] -translate-x-1/2 whitespace-nowrap text-center text-[18.571px] font-bold text-white">%</p>

      {/* Product shelf */}
      <div
        className="absolute left-[18.15px] top-[915.91px] h-[149.416px] w-[149.838px] rounded-[9.286px]"
        style={{
          backgroundImage:
            "linear-gradient(135.08deg, rgb(232,168,58) 0%, rgb(46,123,176) 23.81%, rgb(214,73,43) 47.619%, rgb(58,138,88) 71.429%)",
        }}
        data-node-id="10:140"
        data-name="Product 1"
      />
      <div className="absolute left-[180.23px] top-[915.91px] h-[149.416px] w-[149.838px] rounded-[9.286px] bg-[#ededef]" data-node-id="10:141" data-name="Product 2" />
      <div className="absolute left-[200.49px] top-[949.68px] h-[72.597px] w-[104.253px] rounded-[2.11px] bg-[#34343a]" />
      <div className="absolute left-[252.4px] top-[962.78px] -translate-x-1/2 whitespace-nowrap text-center text-[5.909px] font-medium leading-[0] text-[#cfcfd3]">
        <p className="mb-0 leading-[7.597px]">DRAW YOUR</p>
        <p className="leading-[7.597px]">CINEMATIC MOMENT</p>
      </div>
      <div className="absolute left-[341.88px] top-[915.91px] h-[149.416px] w-[149.838px] rounded-[9.286px] bg-[#241052]" data-node-id="10:144" data-name="Product 3" />

      <div className="absolute left-[298.41px] top-[915.91px] size-[31.656px] rounded-bl-[9.286px] rounded-tr-[9.286px] bg-[#8c8c90]/80" />
      <div className="absolute left-[306.85px] top-[926.46px] h-[8.442px] w-[9.286px] rounded-[0.844px] border-[1.055px] border-solid border-white" />
      <div className="absolute left-[316.14px] top-[928.99px] h-[5.909px] w-[5.487px] rounded-[0.844px] border-[1.055px] border-solid border-white" />
      <div className="absolute left-[308.96px] top-[934.06px] size-[3.377px]">
        <img alt="" className="absolute inset-0 block size-full" src={asset("ellipse6")} />
      </div>
      <div className="absolute left-[316.56px] top-[934.06px] size-[3.377px]">
        <img alt="" className="absolute inset-0 block size-full" src={asset("ellipse6")} />
      </div>

      <div className="absolute left-[136.33px] top-[915.91px] size-[31.656px] rounded-bl-[9.286px] rounded-tr-[9.286px] bg-[#8c8c90]/80" />
      <div className="absolute left-[144.77px] top-[926.46px] h-[8.442px] w-[9.286px] rounded-[0.844px] border-[1.055px] border-solid border-white" />
      <div className="absolute left-[154.06px] top-[928.99px] h-[5.909px] w-[5.487px] rounded-[0.844px] border-[1.055px] border-solid border-white" />
      <div className="absolute left-[146.88px] top-[934.06px] size-[3.377px]">
        <img alt="" className="absolute inset-0 block size-full" src={asset("ellipse6")} />
      </div>
      <div className="absolute left-[154.48px] top-[934.06px] size-[3.377px]">
        <img alt="" className="absolute inset-0 block size-full" src={asset("ellipse6")} />
      </div>

      <div className="absolute left-[18.15px] top-[1072.18px] whitespace-nowrap text-[14.351px] leading-[0] text-[#111]">
        <p className="mb-0 leading-[20.682px]">[배송] 디즈니 픽사 포스터</p>
        <p className="leading-[20.682px]">시즌2</p>
      </div>
      <div className="absolute left-[180.23px] top-[1072.18px] whitespace-nowrap text-[14.351px] leading-[0] text-[#111]">
        <p className="mb-0 leading-[20.682px]">[배송] 메가박스 드로잉 카</p>
        <p className="leading-[20.682px]">드북</p>
      </div>
      <div className="absolute left-[342.73px] top-[1072.18px] whitespace-nowrap text-[14.351px] leading-[0] text-[#111]">
        <p className="mb-0 leading-[20.682px]">[배송] 메</p>
        <p className="leading-[20.682px]">포스터북</p>
      </div>

      {/* AD banner 2 */}
      <div className="absolute left-[18.15px] top-[1163.67px] h-[87.37px] w-[353.701px] rounded-[9.286px] bg-gradient-to-r from-[#0e2c40] to-[#0e4e62]" data-node-id="10:158" data-name="AD banner 2" />
      <p className="absolute left-[67.53px] top-[1177.24px] whitespace-nowrap text-[8.442px] font-medium text-white">티빙 오리지널</p>
      <p className="absolute left-[33.77px] top-[1196.68px] whitespace-nowrap text-[21.948px] font-bold text-white">대리수능</p>
      <div className="absolute left-[39.68px] top-[1225.71px] h-[13.506px] w-[92.013px] rounded-[3.377px] bg-[#e5282b]" />
      <p className="absolute left-[85.68px] top-[1226.47px] -translate-x-1/2 whitespace-nowrap text-center text-[10.13px] font-bold text-white">오직 TVING에서</p>
      <p className="absolute left-[150.68px] top-[1193.05px] whitespace-nowrap text-[10.974px] font-medium text-white">인생이 걸린 단 하루</p>
      <p className="absolute left-[150.68px] top-[1209.93px] whitespace-nowrap text-[0px] font-medium leading-[0] text-white">
        <span className="text-[10.974px] leading-[normal]">{`모든 것을 뒤집을 `}</span>
        <span className="text-[10.974px] leading-[normal] text-[#ff3b3b]">위험한 거래</span>
        <span className="text-[10.974px] leading-[normal]">가 시작된다</span>
      </p>
      <p className="absolute left-[337.66px] top-[1168.11px] whitespace-nowrap text-[6.753px] text-white/80">15세 이상 관람가</p>
      <div className="absolute left-[349.48px] top-[1233.73px] h-[17.305px] w-[22.37px] rounded-br-[9.286px] bg-black/35" />
      <p className="absolute left-[360.45px] top-[1236.6px] -translate-x-1/2 whitespace-nowrap text-center text-[10.13px] font-medium text-[#cfcfd3]">AD</p>
    </div>
  );
}
