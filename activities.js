// The Activities tab: one day at a time on a shared time line, with only the sports the person plays, their plans and calendar, allergies and air,
// everyday jobs, and the sun, moon and stars. Everything is worked out here from the forecast the page already has.
// Kept on the device only: 'act' (sports, days, times, allergies, heat rules on or off), 'plans', 'cal' (events from linked calendars), 'plc' (towns looked up for them, in places.js),
// 'pfc' (forecasts for those towns) and 'norm' (usual temperatures for far-off dates).
// Extra requests, only when needed: the forecast for a plan at another place and past years for a plan more than 16 days away (Open-Meteo), the FAA's TFR list when drone flying is one of the sports or plans, and the National Weather Service's heat levels when heat rules are on (heat.js).
// Warnings, lightning, heat advisories and flight bans come before the weather numbers: rate() asks danger.js and tfr.js about every hour, so nothing here is called good while one of them is on.
// It reads the page's values (W, AQ, loc, SET, deg, hf and so on) only when a function runs, never at load.
(function(G){
'use strict';
const pad=n=>String(n).padStart(2,'0'),MIN=6e4;

// ---------- sports ----------
// Limits are common-sense ones for playing outdoors, in °F, mph and inches. Each sport has:
//  t: feels-like temperature [poor below, fair below, fair above, poor above]   w: [fair above, poor above] steady wind   g: the same for gusts
//  r: rain 0 no matter, 1 fair when likely, 2 poor when likely   wet: hours a court, trail or rock needs to dry   d: dark 0 fine, 1 needs lights, 2 no
//  sn: snow on the ground 0 no matter, 1 in the way, 2 needed   lo: least wind it needs   ice: slippery when wet and freezing   fog: needs to see far
const S={
 run:{n:'Running',t:[5,25,75,92],w:[20,32],g:[30,42],r:1,d:0,ice:1,k:'run jog marathon 5k 10k'},
 walk:{n:'Walking',t:[10,30,85,98],w:[20,32],g:[30,42],r:1,d:0,ice:1,k:'walk stroll dog'},
 hike:{n:'Hiking',t:[10,30,83,96],w:[20,32],g:[32,45],r:1,wet:3,d:2,k:'hike hiking trail trek backpack scout'},
 bike:{n:'Cycling',t:[25,42,86,98],w:[15,25],g:[25,36],r:2,wet:1,d:1,sn:1,ice:1,fog:1,k:'cycling bike ride biking bicycle'},
 mtb:{n:'Mountain biking',t:[25,40,86,98],w:[20,32],g:[30,42],r:2,wet:12,d:2,sn:1,k:'mtb mountain bike'},
 golf:{n:'Golf',t:[38,52,90,101],w:[14,25],g:[24,36],r:2,wet:2,d:2,sn:1,k:'golf tee time driving range'},
 tennis:{n:'Tennis',t:[36,50,87,98],w:[11,19],g:[18,28],r:2,wet:2,d:1,sn:1,k:'tennis'},
 pickle:{n:'Pickleball',t:[38,50,87,98],w:[8,15],g:[14,22],r:2,wet:2,d:1,sn:1,k:'pickleball'},
 basket:{n:'Basketball',t:[36,50,88,99],w:[12,20],g:[20,30],r:2,wet:2,d:1,sn:1,k:'basketball hoops'},
 soccer:{n:'Soccer',t:[20,38,84,96],w:[18,28],g:[28,40],r:1,d:1,sn:1,k:'soccer futbol'},
 football:{n:'Football',t:[15,32,84,96],w:[18,30],g:[30,42],r:1,d:1,sn:0,k:'football flag tackle'},
 baseball:{n:'Baseball',t:[38,50,91,101],w:[16,26],g:[26,38],r:2,wet:3,d:1,sn:1,k:'baseball tee ball little league'},
 softball:{n:'Softball',t:[38,50,91,101],w:[16,26],g:[26,38],r:2,wet:3,d:1,sn:1,k:'softball'},
 volley:{n:'Volleyball',t:[50,62,92,102],w:[10,18],g:[18,28],r:2,wet:1,d:1,sn:1,k:'volleyball beach'},
 lacrosse:{n:'Lacrosse',t:[22,38,85,96],w:[18,28],g:[28,40],r:1,d:1,sn:1,k:'lacrosse lax'},
 rugby:{n:'Rugby',t:[20,34,82,94],w:[20,30],g:[30,42],r:1,d:1,sn:1,k:'rugby'},
 cricket:{n:'Cricket',t:[45,55,92,102],w:[16,26],g:[26,38],r:2,wet:3,d:2,sn:1,k:'cricket'},
 hockey:{n:'Field hockey',t:[25,40,85,96],w:[18,28],g:[28,40],r:1,d:1,sn:1,k:'field hockey'},
 track:{n:'Track and field',t:[30,45,85,96],w:[12,22],g:[22,34],r:1,d:1,sn:1,k:'track meet field cross country'},
 disc:{n:'Disc golf',t:[28,42,88,98],w:[10,20],g:[20,30],r:1,d:2,k:'disc golf frolf'},
 ultimate:{n:'Ultimate',t:[25,40,86,97],w:[12,20],g:[20,30],r:1,d:1,sn:1,k:'ultimate frisbee'},
 skate:{n:'Skateboarding',t:[34,48,90,100],w:[14,24],g:[24,36],r:2,wet:2,d:1,sn:1,k:'skate skateboard skatepark longboard'},
 swim:{n:'Swimming',t:[68,78,106,116],w:[14,24],g:[24,36],r:1,d:1,k:'swim pool swimming beach'},
 paddle:{n:'Kayak and paddle',t:[45,60,93,103],w:[9,15],g:[15,23],r:1,d:2,fog:1,k:'kayak canoe paddle sup rowing raft'},
 sail:{n:'Sailing',t:[42,55,93,103],w:[17,25],g:[23,33],lo:6,r:1,d:2,fog:1,k:'sail sailing regatta'},
 fish:{n:'Fishing',t:[20,38,92,102],w:[13,21],g:[21,31],r:1,d:0,k:'fish fishing angling'},
 climb:{n:'Climbing',t:[30,42,80,92],w:[16,26],g:[26,36],r:2,wet:6,d:2,sn:1,k:'climb climbing boulder crag'},
 ski:{n:'Skiing',t:[-5,12,45,58],w:[18,30],g:[30,45],r:2,d:1,sn:2,k:'ski skiing slopes'},
 board:{n:'Snowboarding',t:[-5,12,45,58],w:[18,30],g:[30,45],r:2,d:1,sn:2,k:'snowboard snowboarding'},
 xc:{n:'Cross-country ski',t:[-5,10,40,50],w:[15,25],g:[25,38],r:2,d:1,sn:2,k:'nordic'},
 horse:{n:'Horse riding',t:[15,35,85,95],w:[16,26],g:[26,36],r:2,wet:4,d:2,ice:1,k:'horse riding trail ride equestrian'},
 spray:{n:'Spraying',spray:1,t:[34,40,90,96],w:[10,15],g:[15,22],r:2,d:2,k:'spray spraying sprayer herbicide pesticide fungicide insecticide'}, // by its own limits, in field.js
 drone:{n:'Drone flying',fly:1,d:1,k:'drone uas uav mapping'},
 camp:{n:'Camping',t:[20,38,88,98],w:[13,23],g:[23,35],r:2,d:0,k:'camp camping campout'},
 out:{n:'Being outside',t:[15,38,88,100],w:[18,30],g:[30,42],r:2,d:0}};
const GROUPS=[['On foot',['run','walk','hike','track','climb']],['Wheels',['bike','mtb','skate']],['Courts and fields',['soccer','basket','tennis','pickle','football','baseball','softball','volley','lacrosse','rugby','hockey','cricket','ultimate']],
 ['Golf and discs',['golf','disc']],['Water',['swim','paddle','sail','fish']],['Snow',['board','ski','xc']],['Outdoors',['drone','camp','horse']],['Fields and yard',['spray']]];
// one-colour drawings of the gear, on a 24 by 24 grid
const P={
 run:'<path d="M3 17.6v-1.9c0-2.3.3-4.6.7-7.2 1.4 1.6 3.4 1.6 4.8-.6l5 4.6c1.2 1.1 2.7 1.5 4.3 1.8 2 .4 3.2 1.3 3.2 3.3Z"/><path d="M3 20h18M10.4 9.7 9 11.2M12.6 11.7l-1.4 1.5"/>',
 walk:'<path d="M9.4 4.2c1.7 0 2.5 1.7 2.4 3.7-.1 1.7-.8 3-.9 4.6l-3.4.3c-.3-1.5-1.1-2.6-1.2-4.2-.1-2.3 1.2-4.4 3.1-4.4ZM7.9 15.4l3-.2c.2 1.6-.3 2.6-1.4 2.7-1.1.1-1.6-.9-1.6-2.5ZM15.6 7.7c1.8.1 2.8 2.1 2.6 4.2-.2 1.6-1 2.6-1.4 4.1l-3.3-.5c0-1.6-.6-3-.6-4.6 0-1.9 1-3.3 2.7-3.2ZM13.2 18l3 .5c-.1 1.6-.7 2.5-1.8 2.3-1.1-.2-1.4-1.3-1.2-2.8Z"/>',
 hike:'<path d="M2.5 19.5 9 6.5l4.2 8 2.3-3.7 6 8.7Z"/><path d="m6.6 11.3 2 1.6 2.2-2.6"/>',
 track:'<path d="M8 5.5h8a6.5 6.5 0 0 1 0 13H8a6.5 6.5 0 0 1 0-13Z"/><path d="M8.3 9h7.4a3 3 0 0 1 0 6H8.3a3 3 0 0 1 0-6Z"/>',
 climb:'<path d="M8.8 3.5h5.4a5 5 0 0 1 4.7 6.7l-2.6 7.2a4.7 4.7 0 0 1-9.1-1.6V5a1.5 1.5 0 0 1 1.6-1.5Z"/><path d="M7.2 7.5v5"/><path d="M10.7 7h3.2a1.7 1.7 0 0 1 1.6 2.3l-2.4 6.6a1.2 1.2 0 0 1-2.4-.4Z"/>',
 bike:'<circle cx="5.8" cy="16" r="3.8"/><circle cx="18.2" cy="16" r="3.8"/><path d="M5.8 16 9.3 9h6.2l2.7 7M9.3 9l3 7H5.8M12.3 16l3.2-7M8 6.7h3M9.3 9l-.6-2.3M15.5 9l-.7-3h2.7"/>',
 mtb:'<path d="M2.5 11.2 7 5l3.2 4.2L13 6l4 5"/><circle cx="6.3" cy="17.6" r="3"/><circle cx="17.7" cy="17.6" r="3"/><path d="m6.3 17.6 3-4.8h5.2l3.2 4.8M9.3 12.8l2.7 4.8H6.3M12 17.6l2.5-4.8"/>',
 skate:'<path d="M2.5 8.5c.7 2 2 3 4 3h11c2 0 3.3-1 4-3"/><circle cx="7.5" cy="15.5" r="2"/><circle cx="16.5" cy="15.5" r="2"/><path d="M7.5 11.5v2M16.5 11.5v2"/>',
 soccer:'<circle cx="12" cy="12" r="9"/><path d="m12 8 3.8 2.8-1.5 4.4H9.7l-1.5-4.4ZM12 8V3.2M15.8 10.8l4.7-1.4M14.3 15.2l2.8 4.1M9.7 15.2l-2.8 4.1M8.2 10.8 3.5 9.4"/>',
 basket:'<circle cx="12" cy="12" r="9"/><path d="M12 3v18M3 12h18M5.6 5.6c3.6 3.4 3.6 9.4 0 12.8M18.4 5.6c-3.6 3.4-3.6 9.4 0 12.8"/>',
 tennis:'<ellipse cx="9.6" cy="8.8" rx="5.7" ry="6.6" transform="rotate(-38 9.6 8.8)"/><path d="m13.8 13.8 6.4 6.6M5.7 11.6l8-6.3M8.4 13.7l6-5M6.6 4.7l6.9 8.7M4.7 7.9l5.4 6.7"/><circle cx="18.6" cy="6" r="2"/>',
 pickle:'<rect x="4" y="2.800" width="9.500" height="12" rx="3.400" transform="rotate(-40 8.700 8.800)"/><path d="m12.700 13.500 6 7"/><circle cx="18.500" cy="7" r="3"/><path d="M17.600 6.100h.01M19.400 6.100h.01M17.600 7.900h.01M19.400 7.900h.01"/>',
 football:'<path d="M4 20c-1.200-7.500 1-12.500 5-14.600C12.300 3.700 16.500 3.400 20 4c.6 3.500.3 7.700-1.400 11C16.500 19 11.500 21.200 4 20Z"/><path d="m8.800 15.200 6.400-6.400M9.900 11.900l2.200 2.200M12 9.800l2.200 2.200M4.200 14.800l5 5M14.800 4.200l5 5"/>',
 baseball:'<circle cx="12" cy="12" r="9"/><path d="M6 5.400c2.900 3.700 2.900 9.500 0 13.200M18 5.400c-2.900 3.700-2.900 9.500 0 13.200M6.300 9.300l2.500-.6M6.300 14.700l2.500.6M17.700 9.300l-2.500-.6M17.700 14.700l-2.500.6"/>',
 softball:'<path d="M20.200 3.800c1.100 1.100.8 2.600-.4 3.800l-9 8.200-2.600-2.600 8.200-9c1.200-1.200 2.700-1.500 3.800-.4Z"/><path d="m9.300 14.700-5 5M3.500 19l1.500 1.500"/><circle cx="17.200" cy="17.400" r="3.300"/>',
 volley:'<circle cx="12" cy="12" r="9"/><path d="M12 12c0-3.600-1.500-6.600-4.400-7.900M12 12c-3.100 1.800-5 4.600-4.700 7.700M12 12c3.100 1.800 6.500 2 9-.1M12 3c3.800 1.400 6 4.700 6 9.100M3.200 13.500c-.2-3.300 1.300-6.300 4-8.200M17.600 19c-3.200 1.100-6.700.4-9.500-1.900"/>',
 lacrosse:'<path d="m3.500 20.500 8-8"/><path d="M11.300 12.700c-1.500-2.800-.7-6 1.700-7.900 2-1.500 4.900-1.800 6.300-.4s1.100 4.300-.4 6.300c-1.900 2.400-4.800 3.500-7.600 2Z"/><path d="m13 7.300 4 4M15.600 5.400l2.900 2.900M12.300 10.300l5.400-5.500M14.700 12.400l4.700-4.700"/>',
 rugby:'<ellipse cx="12" cy="12" rx="10" ry="6.300" transform="rotate(-35 12 12)"/><path d="M6 13.300c3.300-.2 6.800-2.700 8.300-6M9.700 16.900c3.200-.4 6.500-2.800 8-5.900"/>',
 hockey:'<path d="M17.500 3 9.700 15.700c-1.200 2-3.700 2-4.700.4-.5-.8-.4-1.800 0-2.600"/><path d="m19.700 4.300-7.800 12.800c-2.100 3.400-6.900 3.300-8.600.2-.9-1.600-.7-3.300 0-4.700L5 13.500"/><circle cx="17.500" cy="18.500" r="2.300"/>',
 cricket:'<path d="m14.500 3.500 3 3-9.700 9.700a2 2 0 0 1-2.800-2.800Z" transform="rotate(8 11 10)"/><path d="m17 5.300 2.600-2.600"/><path d="M15.500 12v8.500M18.300 12v8.500M21 12v8.500M15 12h6.500"/><circle cx="6" cy="20" r="1.600"/>',
 ultimate:'<ellipse cx="12" cy="10.500" rx="9.500" ry="4.300"/><path d="M2.500 10.500v2.200c0 2.400 4.300 4.300 9.500 4.300s9.500-1.900 9.500-4.300v-2.200"/><ellipse cx="12" cy="9.900" rx="5" ry="1.900"/>',
 golf:'<path d="M9 18V3.500l8.500 3.800L9 11"/><ellipse cx="10.500" cy="18.500" rx="7" ry="2.200"/><circle cx="19.500" cy="15" r="1.500"/>',
 disc:'<path d="M12 2.500v19M8.500 21.500h7M6 5h12M6.500 5l2 9M17.500 5l-2 9M9.500 5l1.200 9M14.500 5l-1.200 9M5.500 14h13l-1.300 3H6.800Z"/>',
 swim:'<path d="M2.500 17c1.600 0 1.600 1.200 3.200 1.200S7.300 17 8.900 17s1.600 1.200 3.100 1.200 1.600-1.200 3.200-1.200 1.600 1.200 3.200 1.200S20 17 21.500 17M2.500 13c1.600 0 1.600 1.200 3.200 1.200S7.300 13 8.900 13s1.600 1.200 3.100 1.200 1.600-1.200 3.200-1.200 1.600 1.200 3.200 1.200S20 13 21.500 13"/><circle cx="17.300" cy="8.300" r="2"/><path d="M6.500 12.500 11 9 8.500 6.300l4.700-1.500"/>',
 paddle:'<path d="M2.500 14.500c5.500 1.300 13.500 1.300 19 0-1.700 3-4.900 4.500-9.500 4.500s-7.800-1.500-9.500-4.500Z"/><path d="M6.300 10.700 17.700 5.300"/><path d="M4 9.900c1.300-.6 2.400-.4 2.700.3.300.7-.4 1.600-1.700 2.200s-2.400.4-2.700-.3.400-1.600 1.700-2.200ZM19 3.600c1.300-.6 2.400-.4 2.700.3s-.4 1.600-1.700 2.200-2.400.4-2.700-.3.400-1.600 1.700-2.200Z"/>',
 sail:'<path d="M11.500 3v12.500M11.500 3c4.500 3 7 7 7.500 12.500h-7.500M9 7c-2 2.200-3.700 5-4.500 8.500H9ZM3 18.500h18c-1 1.800-2.500 2.500-4.500 2.500h-9C5.500 21 4 20.300 3 18.500Z"/>',
 fish:'<path d="M3 12c2.600-4 6-5.500 9.500-5.500 3.300 0 5.700 1.700 7.500 3.500l1.500-2v8L20 14c-1.800 1.800-4.200 3.500-7.500 3.500C9 17.500 5.600 16 3 12Z"/><path d="M7.300 11h.01M11 8.700c1.500 2 1.500 4.600 0 6.600"/>',
 board:'<path d="M3.900 20.100c-1.300-1.300-1-3 .3-4.300L15.800 4.200c1.300-1.300 3-1.600 4.300-.3s1 3-.3 4.300L8.200 19.800c-1.300 1.300-3 1.600-4.300.3Z"/><path d="m7 11 6 6M11 7l6 6"/>',
 ski:'<path d="m4 3.500 14 15.300c.9 1 2 1.200 3 .7M20 3.500 6 18.800c-.9 1-2 1.200-3 .7"/><path d="m9.500 13 2.500 2.700 2.500-2.700"/>',
 xc:'<path d="M2.500 19.500h16c1.500 0 2.500-.8 3-2M5 16.500h12"/><path d="M8.500 16.500 13 4M15.500 16.500 19 5M11.800 3.700l2.500.8M17.800 4.700l2.400.7"/>',
 horse:'<path d="M7 20.500c-2.500-2.700-3.500-5.700-3.500-9A8.500 8.500 0 0 1 12 3a8.500 8.500 0 0 1 8.500 8.500c0 3.300-1 6.300-3.500 9l-3.300-1.600c1.700-2.200 2.600-4.500 2.600-7A4.300 4.300 0 0 0 12 7.500a4.300 4.300 0 0 0-4.300 4.400c0 2.500.9 4.800 2.600 7Z"/><path d="M6 11h.01M18 11h.01M7.600 6.800h.01M16.400 6.800h.01M7.100 15.500h.01M16.900 15.500h.01"/>',
 drone:'<path d="M9.500 10.500h5v3.500h-5ZM9.500 11 6 7.500M14.500 11 18 7.500M9.500 13.500 6 17M14.500 13.500 18 17"/><ellipse cx="5.500" cy="7" rx="3" ry="1.200"/><ellipse cx="18.500" cy="7" rx="3" ry="1.200"/><ellipse cx="5.500" cy="17.500" rx="3" ry="1.200"/><ellipse cx="18.500" cy="17.500" rx="3" ry="1.200"/>',
 spray:'<path d="M9 9.500h5.500c1.300 0 2 .9 2 2.200v7.300c0 1-.6 1.500-1.500 1.500H8.500c-.9 0-1.500-.5-1.500-1.500v-7.300c0-1.300.7-2.200 2-2.200ZM9.500 9.500v-3h4v3M9.500 6.500V4h5.500l-1.500 2.500M9.500 4 7.500 6"/><path d="M18.500 3.500h.01M21 2.500h.01M21 5h.01M18.500 6h.01M21 7.500h.01M9.500 14.500h4.500"/>',
 camp:'<path d="M12 4.500 2.500 19.500h19Z"/><path d="M12 11.500 8 19.500h8Z"/><path d="m10.500 2.500 1.500 2 1.500-2"/>',
 out:'<circle cx="12" cy="12" r="4"/><path d="M12 2.500V5M12 19v2.500M2.500 12H5M19 12h2.500M5.300 5.300 7 7M17 17l1.700 1.700M18.700 5.300 17 7M7 17l-1.700 1.700"/>',
 own:'<path d="m12 3.500 2.600 5.400 5.900.8-4.300 4.100 1.100 5.900L12 16.900l-5.300 2.800 1.100-5.900L3.500 9.700l5.900-.8Z"/>',
 // everyday jobs and small signs
 car:'<path d="M3.500 16.500v-3.300c0-1 .5-1.700 1.500-2l1.700-4c.3-.8 1-1.200 1.800-1.200h7c.8 0 1.500.4 1.800 1.200l1.700 4c1 .3 1.500 1 1.500 2v3.300Z"/><path d="M5.300 11.200h13.400M5 16.500v2h2.300v-2M16.700 16.500v2H19v-2M7 13.900h.01M17 13.900h.01"/>',
 window:'<path d="M4.500 3.500h15v17h-15ZM4.500 12h15M12 3.500v17"/>',
 dog:'<path d="M12 12.500c2.600 0 4.700 2.300 4.700 4.600 0 1.700-1.200 2.600-2.600 2.600-.9 0-1.300-.4-2.100-.4s-1.200.4-2.100.4c-1.400 0-2.600-.9-2.600-2.600 0-2.300 2.100-4.600 4.700-4.600Z"/><ellipse cx="5.300" cy="11.500" rx="1.600" ry="2.100"/><ellipse cx="9.200" cy="7.300" rx="1.700" ry="2.400"/><ellipse cx="14.800" cy="7.300" rx="1.700" ry="2.400"/><ellipse cx="18.700" cy="11.500" rx="1.600" ry="2.100"/>',
 mow:'<path d="M3.500 20.500c0-4 .3-6.500 1.800-9 .5 2.500.6 5.500.2 9M9 20.500c-.4-5.500.2-10 2.700-14 .6 4.700.4 9.500-.7 14M14.500 20.500c-.3-4 .5-7 3-9.500.6 3.500.3 6.500-.8 9.500M2.500 20.500h19"/>',
 wash:'<path d="M12 3.500s5.500 6 5.500 10a5.500 5.500 0 0 1-11 0c0-4 5.500-10 5.500-10Z"/><path d="M9.300 14a2.700 2.700 0 0 0 2.400 2.600M19.500 4v3M18 5.500h3"/>',
 grill:'<path d="M4 9.500h16a8 8 0 0 1-16 0ZM8.500 17 6 21M15.500 17l2.500 4"/><path d="M9 6.500c-.8-1 .8-1.700 0-3M12.500 6.500c-.8-1 .8-1.700 0-3M16 6.500c-.8-1 .8-1.700 0-3"/>',
 shirt:'<path d="m8.500 3.500-5.500 3 1.800 4.200 2.200-.8v10.600h10V9.900l2.200.8L21 6.500l-5.500-3a3.500 3.500 0 0 1-7 0Z"/>',
 plant:'<path d="M12 20.500V11M12 13c0-4-2.700-6.500-7.500-6.500 0 4.200 2.700 6.500 7.500 6.500ZM12 11c0-4.500 2.700-7.500 7.500-7.500 0 4.700-2.700 7.500-7.500 7.500ZM7.500 20.500h9"/>',
 umb:'<path d="M12 3a9 9 0 0 1 9 9H3a9 9 0 0 1 9-9ZM12 12v6.500a2 2 0 0 0 4 0"/>',
 coat:'<path d="m9 3.500-5 2.700-1.500 8.300 3 .7.800-3.700v9h11.400v-9l.8 3.700 3-.7L20 6.200l-5-2.700-3 3.500ZM12 7v13.500"/>',
 sunny:'<circle cx="12" cy="12" r="4"/><path d="M12 2.500V5M12 19v2.500M2.500 12H5M19 12h2.500M5.300 5.300 7 7M17 17l1.700 1.700M18.700 5.300 17 7M7 17l-1.700 1.700"/>',
 pin:'<path d="M12 21s-6.500-6-6.500-11a6.500 6.500 0 0 1 13 0c0 5-6.500 11-6.500 11Z"/><circle cx="12" cy="10" r="2.300"/>',
 cal:'<rect x="3.500" y="5" width="17" height="15.500" rx="2.500"/><path d="M3.500 10h17M8 3v4M16 3v4"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',edit:'<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.200"/><circle cx="9" cy="17" r="2.200"/>',
 tree:'<path d="M12 3a5 5 0 0 1 4.800 6.300A4.300 4.300 0 0 1 15.500 17h-7a4.300 4.300 0 0 1-1.300-7.700A5 5 0 0 1 12 3ZM12 11v10M12 15l2.500-2"/>',
 smoke:'<path d="M4 8.500h9a2.500 2.500 0 1 0-2.300-3.500M4 12.500h13.500a2.500 2.500 0 1 1-2.300 3.500M4 16.500h6.500M3 20.500h12"/>',
 weed:'<path d="M12 21V8M12 8c0-2 .8-4 2.500-5M12 11c-2-.4-3.500-1.800-4-4M12 14c2.300-.3 4-1.700 4.800-4M12 17.500c-2.700-.3-4.700-1.800-5.500-4.500M9 21h6"/>'};
P.grass=P.mow;
const ic=(k,sz=22)=>`<svg class="si" width="${sz}" height="${sz}" viewBox="0 0 24 24" aria-hidden="true">${P[k]||P.own}</svg>`;

// ---------- saved choices ----------
const TIMES={any:['Any time',6,22],am:['Morning',6,12],pm:['Afternoon',12,17],eve:['Evening',17,22]};
const ALS={tree:'Tree pollen',grass:'Grass pollen',weed:'Weed pollen',dust:'Dust',smoke:'Smoke and smog'};
[S,TIMES,ALS].forEach(o=>Object.setPrototypeOf(o,null)); // looked up by saved text, so nothing but their own entries may answer
let ACT,PLANS,CAL;
// everything read back from storage is checked, so a damaged or edited value can't break the page
function readAll(){
 const a=store('act')||{};ACT={sp:[],al:[]};
 (Array.isArray(a.sp)?a.sp:[]).slice(0,40).forEach(x=>{if(!x||typeof x.id!='string')return;const own=x.id.startsWith('own:');if(!own&&(!S[x.id]||x.id=='out'))return;if(ACT.sp.some(y=>y.id==x.id))return;
  ACT.sp.push({id:own?x.id.slice(0,44):x.id,d:Array.isArray(x.d)?[...new Set(x.d.filter(n=>Number.isInteger(n)&&n>=0&&n<7))].sort():[0,1,2,3,4,5,6],t:TIMES[x.t]?x.t:'any'})});
 if(Array.isArray(a.al))ACT.al=a.al.filter(k=>ALS[k]);if(a.heat===1)ACT.heat=1;HEAT.set(ACT.heat); // heat rules (heat.js): on or off for every sport they cover
 const okD=s=>/^\d{4}-\d\d-\d\d$/.test(s),okT=s=>/^\d\d:\d\d$/.test(s);
 PLANS=(Array.isArray(store('plans'))?store('plans'):[]).filter(p=>p&&typeof p.t=='string'&&okD(p.d)).slice(0,300).map(p=>({id:String(p.id||p.d+p.t).slice(0,40),t:p.t.slice(0,80),d:p.d,a:okT(p.a)?p.a:'',b:okT(p.b)?p.b:'',rep:p.rep=='week'?'week':'',k:typeof p.k=='string'?p.k.slice(0,44):'',
  at:p.at&&isFinite(p.at.lat)&&isFinite(p.at.lon)?{lat:+p.at.lat,lon:+p.at.lon,name:String(p.at.name||'').slice(0,80)}:null}));
 const c=store('cal')||{};CAL={hide:(Array.isArray(c.hide)?c.hide:[]).map(x=>String(x).slice(0,120)).slice(0,200),list:(Array.isArray(c.list)?c.list:[]).filter(x=>x&&Array.isArray(x.ev)).slice(0,8).map(x=>({id:String(x.id).slice(0,20),name:String(x.name||'Calendar').slice(0,60),src:x.src=='ios'||x.src=='google'?x.src:'file',at:+x.at||0,...(x.src=='google'?{who:String(x.who||'').slice(0,254),cals:(Array.isArray(x.cals)?x.cals:[]).slice(0,12).map(n=>String(n).slice(0,60)),only:!!x.only,out:!!x.out}:{}),
  ev:x.ev.filter(e=>e&&typeof e.t=='string'&&(e.all?okD(e.s)&&okD(e.e):isFinite(e.s)&&isFinite(e.e))).slice(0,400).map(e=>({id:String(e.id||'').slice(0,240),t:e.t.slice(0,120).trim()||'Busy',loc:String(e.loc||'').slice(0,200),all:e.all?1:0,s:e.s,e:e.e,...(typeof e.adr=='string'&&e.adr?{adr:e.adr.slice(0,200)}:{}),...(e.at&&Math.abs(e.at.lat)<=90&&Math.abs(e.at.lon)<=180?{at:{lat:+e.at.lat,lon:+e.at.lon}}:{})}))}))};
 CAL.off=(Array.isArray(c.off)?c.off:[]).map(x=>String(x).slice(0,200)).slice(-60)}
const save=k=>store(k,k=='act'?ACT:k=='plans'?PLANS:CAL);
const spec=id=>id.startsWith('own:')?{...(FIELD.says(id.slice(4))?S.spray:{...S.out,d:1}),n:id.slice(4),k:''}:S[id]||S.out; // "Spray herbicide" goes by the spraying limits
const icon=(id,sz)=>ic(id.startsWith('own:')?FIELD.says(id.slice(4))?'spray':'own':id,sz);

// ---------- time ----------
const hh=h=>h%1?tf('2000-01-01T'+pad(Math.floor(h)%24)+':'+pad(Math.round(h%1*60))):hf('2000-01-01T'+pad(((h%24)+24)%24)+':00'); // the hours of a drone can end at a minute, with the daylight
const span=(a,b)=>a<=0&&b>=24?'all day':hh(a)+' to '+hh(b);
const dayDate=d=>new Date(d+'T12:00');
const addD=(d,n)=>{const t=new Date(d+'T12:00Z');t.setUTCDate(t.getUTCDate()+n);return t.toISOString().slice(0,10)};
const today=()=>W.current.time.slice(0,10),nowH=()=>{const t=new Date(Date.now()+(W.utc_offset_seconds||0)*1e3).toISOString();return t.slice(0,10)>today()?23.98:Math.max(+t.slice(11,13)+ +t.slice(14,16)/60,t.slice(0,10)==today()?0:+W.current.time.slice(11,13))}; // the clock at the place, also when the app has been open for a while
const wd=d=>dayDate(d).getDay();
const dname=(d,long)=>d==today()?'Today':d==addD(today(),1)?'Tomorrow':dayDate(d).toLocaleDateString([],long?{weekday:'long',month:'long',day:'numeric'}:{weekday:'short',month:'short',day:'numeric'});
const hm=h=>pad(Math.floor(h))+':'+pad(Math.round(h%1*60)); // 7.5 as 07:30, for a plan's times
const mins=s=>+s.slice(0,2)*60+ +s.slice(3,5);
const at2=(d,m)=>tf(`${d}T${pad(Math.floor(m/60)%24)}:${pad(Math.round(m%60))}`);

// a forecast to rate against: the page's own, or the one for a plan at another place
const here=()=>({w:W,aq:AQ,l:loc});
const ix=(X,d)=>X.w.hourly.time.indexOf(d+'T00:00');
const dIx=(X,d)=>X.w.daily.time.indexOf(d);
// is there an hourly forecast for this day?
const has=(X,d)=>{const i=ix(X,d);return i>=0&&X.w.hourly.temperature_2m[i+12]!=null&&dIx(X,d)>=0};

// ---------- rating one hour ----------
// what danger.js and tfr.js say about one hour of a forecast: [how bad, words, order]. Hours that are over, and days past the reach of any warning, have nothing
function danger(id,X,k){const l=X.l||loc,t0=hourMs(X.w,k),t1=t0+36e5,now=Date.now();if(t1<=now||t0>now+8*864e5)return [];
 if(!spec(id).fly)return DGR.hour(l,t0,t1,id);
 // a drone goes by the Drone tab's own list of warnings, by the lightning there, and by the flight bans and the airspace at its pin
 const o=[],mine=fkey(l)==fkey(loc),spot=mine&&pin&&pinFor===loc&&!G.SPOTS.far()?pin:{lat:l.lat,lng:l.lon},st=TFR.state(),A=DGR.of(l),w=warnAt(Math.max(t0,now),t1,A.list);
 if(w.st)o.push([w.st,w.why.replace(/ in effect$/,''),9]);else if(A.st=='err'&&t0<now+864e5)o.push([1,'Storm warnings could not be checked',2]);
 if(mine){const lt=boltAt(spot);if(lt.st&&t0<lt.to)o.push([lt.st,lt.why.split('.')[0].replace(/, so .*/,''),9])}else{const s=DGR.there(l);if(s.lv==2&&t0<s.clear||s.lv==1&&t0<now+36e5)o.push([s.lv,`Lightning ${s.b?mi(s.b.mi):'30 mi'} away`,9])}
 const b=TFR.hour(spot,t0);if(b)o.push([b,b>1?'Flight ban (TFR)':'A TFR here needs a look',8]);else if(st!='ok'&&t0<now+864e5&&TFR.look(spot).us)o.push([1,st=='wait'?'Checking flight bans':'Flight bans could not be fully checked',1]);
 const a=airNow(l,spot);if(a&&a.st==2)o.push([2,a.zero?'The FAA’s map says 0 ft here':'Restricted airspace',7]);
 return o.sort((x,y)=>y[0]-x[0]||y[2]-x[2])}
// what the Drone tab found out about the airspace at the pin, when that was checked and the pin is at this place
const airNow=(l,spot)=>fkey(l)==fkey(loc)&&pin&&pinFor===loc&&Math.abs(pin.lat-l.lat)<.2&&Math.abs(pin.lng-l.lon)<.2&&AIRS.st!='wait'?airRate(spot):null;
// returns [0 good, 1 fair, 2 poor, reasons with the worst first]
function rate(id,X,k,lit){ // lit: they play in the evening, so a field with lights is taken as given
 const sp=spec(id),h=X.w.hourly,v=(n,j=k)=>h[n]?h[n][j]:null,why=[];let s=0;
 const hit=(n,t,p=0)=>{s=Math.max(s,n);why.push([n,t,p])},done=()=>{why.sort((x,y)=>y[0]-x[0]||(y[2]||0)-(x[2]||0));return [s,HEAT.order(why)]}; // the third number puts a storm ahead of a reason that is only as bad
 const f=v('apparent_temperature'),T0=v('temperature_2m'),ws=v('wind_speed_10m')??0,g=v('wind_gusts_10m')??0,p=v('precipitation_probability')??0,mm=v('precipitation')??0,c=v('weather_code')??0,day=v('is_day'),sd=(v('snow_depth')??0)*39.37;
 if(f==null||T0==null)return null; // what else is missing is added by BK.play() below, as a caution
 danger(id,X,k).forEach(x=>hit(...x));
 if(!sp.fly&&c>=95&&(p>=25||mm>0))hit(2,'Thunderstorms',5);
 if(sp.spray){FIELD.hour(X,k).forEach(x=>hit(...x));return done()}
 const a=X.aq&&X.aq.h?X.aq.h.us_aqi[X.aq.h.time.indexOf(h.time[k])]:null;
 if(a>150)hit(2,'Unhealthy air');else if(a>100)hit(1,'Air is poor for sensitive people');
 if(sp.fly){const r=X.w===W?flyAt(k,k>=I?skyAt(k):{}):fly({solid:v('cloud_cover_low')>=80,ws:v('wind_speed_10m'),g:v('wind_gusts_10m'),w120:v('wind_speed_120m'),vis:v('visibility')==null?null:v('visibility')/1609.34,precip:v('precipitation'),pop:v('precipitation_probability'),temp:T0,dew:v('dew_point_2m'),lowC:lowAt({cloud_cover_low:[],cloud_cover:[],...h},k),day,code:v('weather_code'),...(BK.on(X.w)?BK.air(h,k,{}):{})});
  if(r.st)hit(r.st,r.why[0],r.top=='thunderstorms'?5:0);if(!DWIN.part(X.w,k))DWIN.night()?hit(0,'After dark, with a flashing light and night training'):hit(1,'After dark');return done()}
 const [t0,t1,t2,t3]=sp.t;
 if(f<t0)hit(2,'Too cold, feels like '+deg(f));else if(f<t1)hit(1,'Cold, feels like '+deg(f));else if(f>t3)hit(2,'Too hot, feels like '+deg(f));else if(f>t2)hit(1,'Hot, feels like '+deg(f));
 if(HEAT.on(id)){const x=HEAT.hour(id,X,k);if(x){s=Math.max(s,x[0]);why.push(x)}}
 if(ws>sp.w[1]||g>sp.g[1])hit(2,'Strong wind, gusts '+spdU(g));else if(ws>sp.w[0]||g>sp.g[0])hit(1,'Windy, gusts '+spdU(g));
 if(sp.lo&&v('wind_speed_10m')!=null&&ws<sp.lo)hit(ws<sp.lo*.6?2:1,'Light wind, '+spdU(ws));
 const snow=isSnow(c),ww=wetWord(c);if(isIce(c)&&(p>=20||mm>0))hit(2,ww,4);
 if(sp.r==2&&!(snow&&sp.sn==2)){if(p>=60||mm>=.02&&p>=40)hit(2,ww+' likely, '+p+'%');else if(p>=35)hit(1,'Chance of '+ww.toLowerCase()+', '+p+'%')}
 else if(sp.r==1){if(p>=70&&mm>=.1)hit(2,'Heavy '+(snow?'snow':'rain'));else if(p>=50)hit(1,ww+' likely, '+p+'%')}
 if(sp.wet){const n=Math.ceil(sp.wet*(T0<45?1.5:1));let q=0;for(let j=Math.max(0,k-n);j<k;j++)q+=v('precipitation',j)??0;if(q>=.1)hit(sp.wet>=3||q>=.3?2:1,'Still wet from earlier');else if(q>=.02)hit(1,'May still be damp')}
 if(sp.sn==1){if(sd>=2)hit(2,'Snow on the ground');else if(sd>=.5)hit(1,'Some snow on the ground')}
 BK.play(sp,h,k,X.w).forEach(x=>hit(...x));if(sp.sn==2&&v('snow_depth')!=null){if(sd<1)hit(2,'No natural snow here');else if(sd<6)hit(1,'Thin natural snow')}
 if(sp.ice&&T0<=33){let q=0;for(let j=Math.max(0,k-8);j<=k;j++)q+=v('precipitation',j)??0;if(q>.01)hit(1,'Ice possible')}
 if(sp.fog&&v('visibility')!=null&&v('visibility')<1609)hit(1,'Fog');
 if(!day&&sp.d&&!(lit&&sp.d==1))hit(sp.d==2?2:1,'After dark');
 return done()}
// the best stretch of a day inside the time of day picked, from now on: {s, a, b, why}
function best(id,X,d,t='any'){
 const i=ix(X,d);if(i<0||!has(X,d))return null;
 let [,a,b]=TIMES[t]||TIMES.any;const wall=X.w===W&&d==today()?Math.floor(nowH()):0;if(d==today()&&X.w===W)a=Math.max(a,wall);
 const R=[];for(let h=a;h<b;h++)R.push([h,rate(id,X,i+h,t=='eve')]);if(!R.length)return {s:3,over:1};
 // a drone that stays on the ground after sunset: the dark hours are left out, and the first and last hour count only as far as the daylight goes
 const sunk=spec(id).fly&&!DWIN.night(),part=h=>DWIN.part(X.w,i+h),nf=wall?nowH():0,lit=h=>{const p=part(h);return p&&h+p[1]/60>nf?p:null},day=sunk&&[...Array(24).keys()].some(part);
 if(sunk){if(wall&&day&&![...Array(24).keys()].some(h=>h>=wall&&lit(h)))return {s:3,over:1};R.forEach(x=>{if(!lit(x[0]))x[1]=null})}
 const need=Math.min(2,R.filter(x=>x[1]).length||1),cut=q=>{if(!sunk)return q;const p=lit(q.a)[0]/60,e=1-lit(q.b-1)[1]/60;return {a:q.a+p,b:q.b-e,all:!p&&!e&&q.b-q.a==R.length}},long=q=>q&&q.b-q.a>=need&&(!sunk||(x=>x.b-x.a>.16)(cut(q)));
 const run=m=>{let q=null,o=null;for(const [h,r] of R){if(r&&r[0]<=m){if(!o)o={a:h,b:h+1};else o.b=h+1;if(!q||o.b-o.a>q.b-q.a)q={...o}}else o=null}return q};
 const top=(m,x)=>{const c={},L=[];R.forEach(([h,r])=>{if(r&&(!x||h>=x.a&&h<x.b)){L.push(r[1]);r[1].filter(w=>w[0]>=m).slice(0,1).forEach(w=>{const k=w[1].split(',')[0].replace(/\d+/g,'');(c[k]=c[k]||[0,w])[0]++})}});return HEAT.lead((Object.values(c).sort((p,q)=>q[0]-p[0])[0]||[])[1],L)};
 const g=run(0);if(long(g))return {s:0,all:g.b-g.a==R.length,...cut(g)};
 const o=run(1);if(long(o))return {s:1,why:top(1,o),all:o.b-o.a==R.length,...cut(o)};
 return {s:2,why:top(2)||top(1)||(sunk?day?'After dark':'The sun does not rise':'')}}
const WORD=['Good','Fair','Poor'];
const tell=(r,t)=>!r?'No forecast yet':r.over?'Over for today':r.s==2?r.why||'Poor all day':(r.all&&r.b-r.a>3?({any:'All day',am:'All morning',pm:'All afternoon',eve:'All evening'})[t||'any']:span(r.a,r.b))+(r.s==1&&r.why?'. '+r.why:'');

// ---------- plans and calendar ----------
const words=Object.keys(S).filter(k=>k!='out').flatMap(k=>S[k].k.split(' ').concat(S[k].n.toLowerCase()).map(w=>[w,k])).filter(([w])=>w.length>2&&!/^(and|spray|field|trail|ride|riding|meet|time|range|country|flag|beach|pool)$/.test(w)).sort((a,b)=>b[0].length-a[0].length);
const guess=t=>{if(FIELD.says(t))return 'spray';const s=' '+String(t).toLowerCase().replace(/[^a-z0-9]+/g,' ')+' ';const w=words.find(([w])=>s.includes(' '+w+' ')||s.includes(' '+w+'s '));return w?w[1]:''};
const first=l=>/^\s*(https?:|www\.)/i.test(l||'')?'Online':String(l||'').split(',')[0].trim();
// everything on one day: the person's plans and their calendar, as {src, t, m0, m1, all, loc, at, k}
function items(d,tz){const o=[];
 PLANS.forEach(p=>{if(p.d==d||p.rep=='week'&&p.d<d&&wd(p.d)==wd(d)){const a=p.a?mins(p.a):null,b=p.b?mins(p.b):null;o.push({src:'plan',id:p.id,t:p.t,m0:a??0,m1:a==null?1440:b!=null&&b!=a?b>a?b:b+1440:a+60,all:a==null,loc:'',at:p.at,k:p.k||guess(p.t),rep:p.rep})}});
 const z=tz||W.timezone;
 // the place of a calendar event: its own when it has one that can be found, else the one open in the app
 const own=e=>{if(!e.loc&&!e.at)return {};const a=e.adr||e.loc||'at';if(CAL.off.includes(e.loc))return {adr:a,off:1};if(e.at)return {adr:a,at:{...e.at,name:first(e.loc)||'its location',ev:1}};const p=G.PLC.get(a);return p?{adr:a,at:{...p,ev:1}}:p===null?{adr:a,miss:1}:{adr:a,ask:1}};
 CAL.list.forEach(c=>c.ev.forEach(e=>{if(CAL.hide.includes(e.t))return;
  if(e.all){if(e.s<=d&&e.e>=d)o.push({src:'cal',id:e.id,t:e.t,m0:0,m1:1440,all:1,loc:e.loc,k:guess(e.t),cal:c.name,...own(e)});return}
  if(Math.abs(e.s-Date.parse(d+'T12:00Z'))>4*864e5&&!(e.s<Date.parse(d+'T12:00Z')&&e.e>Date.parse(d+'T00:00Z')))return;
  const a=ICS.local(e.s,z),b=ICS.local(Math.max(e.s,e.e-1),z);if(a.d>d||b.d<d)return;
  const m0=a.d<d?0:a.m,m1=b.d>d?1440:Math.max(m0+15,b.m+1);o.push({src:'cal',id:e.id,t:e.t,m0,m1,all:m1-m0>=1440?1:0,loc:e.loc,k:guess(e.t),cal:c.name,...own(e)})}));
 return o.sort((x,y)=>y.all-x.all||x.m0-y.m0)}
// forecasts for plans and events at other places: the saved copy if it is fresh, else asked for once and kept, so they also show with no signal
const PX={},FRESH=6*36e5,PKEEP=8,PF=['temperature_2m','apparent_temperature','precipitation_probability','precipitation','weather_code','is_day','wind_speed_10m','wind_gusts_10m','wind_speed_120m','snow_depth','visibility','dew_point_2m','cloud_cover_low','cloud_cover'];
// within 8 km it is the same forecast
const near=(a,b)=>{const y=(a.lat-b.lat)*111,x=(a.lon-b.lon)*111*Math.cos(a.lat*Math.PI/180);return x*x+y*y<64};
// only the hours and values that a plan is rated by are kept, for the last few places
const good=x=>Date.now()-x.t<(BK.on(x.w)?36e5:FRESH);
function pSave(k,w,t=Date.now()){const h={time:w.hourly.time};PF.forEach(n=>{if(w.hourly[n])h[n]=w.hourly[n].map(v=>v==null?null:n=='snow_depth'||n=='precipitation'?+v.toFixed(3):Math.round(v))});
 const o=store('pfc')||{};o[k]={t,w:{...(BK.on(w)?{src:w.src}:{}),timezone:w.timezone,utc_offset_seconds:w.utc_offset_seconds,current:{},hourly:h,daily:{time:w.daily.time,sunrise:w.daily.sunrise,sunset:w.daily.sunset}}};
 const ks=Object.keys(o).sort((a,b)=>o[b].t-o[a].t).slice(0,PKEEP),q={};ks.forEach(x=>q[x]=o[x]);if(store('pfc',q)===null)try{localStorage.removeItem('pfc')}catch(e){}}
function pKept(k){const s=(store('pfc')||{})[k];try{if(!s||!s.w||!s.w.hourly||!s.w.hourly.time||!PF.every(n=>n=='snow_depth'||Array.isArray(s.w.hourly[n])))return null;ICS.zone(s.w.timezone);const w=rebase(s.w);return w&&{w,aq:null,t:s.t}}catch(e){return null}}
// ---------- a place that is deleted ----------
// plans still to come at a place (k as fkey). A plan has its own copy of its place, so it goes on without the saved one
const todayL=()=>W?today():new Date(Date.now()-864e5).toLocaleDateString('en-CA'),ahead=p=>p.rep||p.d>=todayL();
const uses=k=>{if(!ACT)readAll();return PLANS.filter(p=>p.at&&fkey(p.at)==k&&ahead(p)).length};
// The place l is off the person's list. Plans there keep its forecast; with none to come, plans that are over lose the place, and what was kept for plans there goes
function leave(l){const k=fkey(l);if(uses(k)){const s=fcGet(l),o=pKept(k);if(s&&s.W&&!(o&&o.t>=s.t)){const w=rebase(s.W);if(w)pSave(k,w,s.t)}return}
 if(PLANS.some(p=>p.at&&fkey(p.at)==k)){PLANS.forEach(p=>{if(p.at&&fkey(p.at)==k)p.at=null});save('plans')}
 delete PX[k];const drop=(n,hit)=>{const o=store(n);if(!o||typeof o!='object')return;const ks=Object.keys(o).filter(hit);if(ks.length){ks.forEach(x=>delete o[x]);store(n,o)}},at=(+l.lat).toFixed(1)+','+(+l.lon).toFixed(1)+'|';drop('pfc',x=>x==k);drop('norm',x=>x.startsWith(at))}
// a plan was deleted, moved or is over: a place that was only left in it goes too
function left(at){if(at&&!MINE(fkey(at))){leave(at);fcForget(at)}}
// {w, aq, t}, or null while it loads, or {bad} when it could not be loaded
function ctx(at){if(!at||fkey(at)==fkey(loc)||at.ev&&near(at,loc))return here();const X=away(at);if(X&&X.w)X.l=at;return X}
function away(at){const k=fkey(at),now=Date.now(),c=PX[k];
 if(c&&c.w&&good(c))return c;if(c&&now-c.q<3e5)return c.w||c.bad?c:null;
 const s=fcGet(at);if(s&&s.W&&now-s.t<FRESH){const w=rebase(s.W);if(w)return PX[k]={w,aq:s.AQ,t:s.t,q:now}}
 const old=c&&c.w?c:pKept(k);if(old&&good(old))return PX[k]={...old,q:now};
 if(!navigator.onLine){PX[k]={...(old||{bad:1}),q:now-27e4};return PX[k]}
 PX[k]={...(old||{}),q:now};const no=()=>{PX[k]={...(old||{bad:1}),q:Date.now()};render()};
 fetchWx(at,'plan',w=>{PX[k]={w,aq:null,t:Date.now(),q:now};render()}).then(r=>{if(!r)return no();PX[k]={w:r.W,aq:r.AQ,t:Date.now(),q:now};pSave(k,r.W);render()}).catch(no);return old||null}
// the weather during one item
function wxFor(it,d){if(it.ask){G.PLC.ask(it.adr,render);return {wait:1}}
 if(d>addD(today(),15))return {far:1};const X=ctx(it.at);if(!X)return {wait:1};if(X.bad)return {bad:1};
 // an event's hours are shown in the time of the place on screen, and read off its own place's forecast in that place's time
 let day=d,m0=it.m0,m1=it.m1;if(it.src=='cal'&&!it.all&&X.w.timezone!=W.timezone){const [y,m,q]=d.split('-').map(Number),l=ICS.local(ICS.at(y,m,q,Math.floor(m0/60),m0%60,ICS.zone(W.timezone)),X.w.timezone);day=l.d;m1=l.m+m1-m0;m0=l.m}
 if(!has(X,day))return {far:1,bk:BK.on(X.w)};
 const id0=it.k,i=ix(X,day),h=X.w.hourly;let a=Math.floor(m0/60),b=Math.ceil(m1/60);if(it.all){a=8;b=id0=='camp'?32:21}b=Math.min(m1>1440||b>24?h.time.length-i:24,Math.max(a+1,b));
 const g=(n,f)=>{const L=(h[n]||[]).slice(i+a,i+b).filter(x=>x!=null);return L.length?f(...L):null},mid=i+Math.min(b-1,Math.floor((a+b-1)/2)),codes=h.weather_code.slice(i+a,i+b),wet=Math.max(0,...codes);
 const id=it.k&&(S[it.k]||it.k.startsWith('own:'))?it.k:'out',R=[];for(let q=a;q<b;q++){const r=rate(id,X,i+q);if(r)R.push(r)}
 const dusk=id=='drone'&&!it.all?DWIN.plan(X.w,day,m0,m1):'',late=dusk&&DWIN.night()?dusk+', so a flashing light must be on':dusk; // a flight that starts before sunrise or goes on after sunset, to the minute
 // the time is already set, so being after dark is no news, except for a drone
 const Y=R.flatMap(r=>r[1]).filter(x=>id=='drone'||x[1]!='After dark'),s=Math.max(late&&!DWIN.night()?1:0,...Y.map(x=>x[0])),w=Y.filter(x=>x[0]==s).sort((x,y)=>(y[2]||0)-(x[2]||0))[0]; // a storm is named before the heat
 // a warning at a place that is not on the person's own list is not looked up, and one that did not load is said
 const soon=hourMs(X.w,i+a)<Date.now()+864e5,ws=soon&&X.l?DGR.of(X.l).st:'ok';
 const away=X.l&&fkey(X.l)!=fkey(loc),nw=away&&(ws=='no'&&inNWS(X.l)||ws=='err'),nl=away&&inNWS(X.l)&&hourMs(X.w,i+a)<Date.now()+36e5&&hourMs(X.w,i+b-1)+36e5>Date.now()&&DGR.there(X.l).st=='no';
 return {nw:nw&&nl?'Storm warnings and lightning there were not checked':nw?'Storm warnings there were not checked':nl?'Lightning there was not checked':'',X,lo:g('temperature_2m',Math.min),hi:g('temperature_2m',Math.max),fe:h.apparent_temperature[mid],p:g('precipitation_probability',Math.max),g:g('wind_gusts_10m',Math.max),c:wet>=51?wet:h.weather_code[mid],wet:wetWord(wet).toLowerCase(),day:h.is_day[mid],s,why:HEAT.on(id)&&HEAT.plan(id,X,i+a,i+b,R)||(w?id=='out'?w[1].replace(/^Too (cold|hot)/,'Very $1'):!late?w[1]:/^After dark/.test(w[1])?late:w[1]+'. '+late:late),id}}
// the place an event's forecast is for, so a wrong match is easy to spot
const fcFor=it=>it.src!='cal'||!it.adr||it.ask?'':it.at?it.at.name:loc.name;

// usual temperatures for a date beyond the forecast: the week around it in each of the last 5 years, kept on the device
const NORM={busy:{},n:0};
function normal(at,d){const l=at||loc,key=(+l.lat).toFixed(1)+','+(+l.lon).toFixed(1)+'|'+d.slice(5),all=store('norm')||{};
 if(all[key])return all[key];if(NORM.busy[key]||!navigator.onLine||NORM.n>=6)return null;NORM.busy[key]=1;NORM.n++;
 const y=+d.slice(0,4),this_=+today().slice(0,4),reqs=[];
 for(let q=1;q<=5;q++){const m=(y>this_?this_+1:y)-q+'-'+(d.slice(5)=='02-29'?'02-28':d.slice(5)),e=addD(m,3);if(e>addD(today(),-7))continue;
  reqs.push(fetch('https://archive-api.open-meteo.com/v1/archive?latitude='+(+l.lat).toFixed(2)+'&longitude='+(+l.lon).toFixed(2)+'&start_date='+addD(m,-3)+'&end_date='+e+'&daily=temperature_2m_max,temperature_2m_min,precipitation_sum&temperature_unit=fahrenheit&precipitation_unit=inch&timezone=auto').then(r=>r.ok?r.json():null))}
 Promise.allSettled(reqs).then(rs=>{const D=rs.map(r=>r.value&&r.value.daily).filter(Boolean),fl=n=>D.flatMap(x=>x[n]||[]).filter(x=>typeof x=='number'),av=a=>a.reduce((p,q)=>p+q,0)/a.length,H=fl('temperature_2m_max'),L=fl('temperature_2m_min'),P2=fl('precipitation_sum');
  if(H.length<7||L.length<7)return;const o=store('norm')||{},ks=Object.keys(o);if(ks.length>80)ks.slice(0,20).forEach(k=>delete o[k]);
  o[key]={h:+av(H).toFixed(1),l:+av(L).toFixed(1),r:P2.length?Math.round(P2.filter(x=>x>=.01).length/P2.length*100):null};store('norm',o);render()});
 return null}

// ---------- pollen ----------
// Europe has a real pollen forecast (Copernicus, through Open-Meteo). The US and southern Canada have no free one, so there the app shows an estimate:
// where each season stands on this date at this latitude, moved up or down by the day's rain, wind and warmth. Season timing: Lo and others 2019.
const PN=['None','Low','Moderate','High','Very high'];
// grains per cubic meter where each level starts
const PCUT={tree:[1,15,90,500],grass:[1,5,20,100],weed:[1,10,50,200]};
const doy=d=>Math.round((Date.parse(d+'T00:00Z')-Date.parse(d.slice(0,4)+'-01-01T00:00Z'))/864e5)+1,fromDoy=(y,n)=>new Date(Date.UTC(y,0,n)).toISOString().slice(0,10);
function seasons(lat,lon){const c=(a,b,v)=>Math.max(a,Math.min(b,v)),n=lat-30;
 const tr={a:c(20,125,28+n*6),p0:c(40,140,50+n*5.6),p1:c(75,160,85+n*4.6),b:c(120,185,130+n*3.4)},gr={a:c(60,150,80+n*4.4),p0:c(100,165,115+n*3.2),p1:c(165,200,190-n*.6),b:c(215,320,310-n*6)},we={a:c(213,235,235-n*1.3),p0:c(235,262,258-n*1.4),p1:c(255,290,283-n*1.9),b:c(275,335,325-n*3.4)};
 const S1={tree:[tr],grass:[gr],weed:[we]};
 // mountain cedar in central Texas starts in mid December, peaks in mid January and tapers off by early March (Texas A&M Forest Service)
 if(lat>28&&lat<35.5&&lon>-103&&lon<-96)S1.tree.push({a:347,p0:365,p1:392,b:424,cedar:1});return S1}
function pollen(X,d,l){const o={};const h=X.aq&&X.aq.h;
 if(h&&(h.grass_pollen||[]).some(v=>v!=null)){const js=h.time.map((t,j)=>t.startsWith(d)?j:-1).filter(j=>j>=0),mx=ns=>{let m=null;js.forEach(j=>{let s=null;ns.forEach(n=>{const v=h[n]&&h[n][j];if(v!=null)s=(s||0)+v});if(s!=null&&(m==null||s>m))m=s});return m};
  for(const [k,ns] of [['tree',['alder_pollen','birch_pollen','olive_pollen']],['grass',['grass_pollen']],['weed',['mugwort_pollen','ragweed_pollen']]]){const v=mx(ns);o[k]=v==null?null:{lv:PCUT[k].filter(c=>v>=c).length,v:Math.round(v)}}
  return {kind:'real',...o,none:!js.length}}
 if(!(l.lat>=24&&l.lat<=50&&l.lon>=-125&&l.lon<=-66))return {kind:'no'};
 const y=+d.slice(0,4),n=doy(d),S1=seasons(l.lat,l.lon),i=dIx(X,d),i0=ix(X,d),wx=has(X,d);
 let rain=0,wind=0,hi=null;if(wx){const h2=X.w.hourly;for(let j=i0+6;j<i0+20;j++){rain+=h2.precipitation[j]??0;wind=Math.max(wind,h2.wind_speed_10m[j]??0)}hi=X.w.daily.temperature_2m_max[i]}
 for(const k of ['tree','grass','weed']){let lv=0,nx=null,cedar=0;
  for(const s of S1[k])for(const off of [0,365]){const q=n+(s.b>365?off:0);if(s.b<=365&&off)continue;
   if(q>=s.a&&q<=s.b){const v=q>=s.p0&&q<=s.p1?3:q<s.p0?(q-s.a)/(s.p0-s.a)>.5?2:1:(s.b-q)/(s.b-s.p1)>.5?2:1;if(v>lv){lv=v;cedar=s.cedar||0}}}
  if(!lv)for(const s of S1[k]){const st=fromDoy(s.a>n?y:y+1,s.a);if(!nx||st<nx)nx=st}
  if(lv&&wx){if(rain>=.1)lv--;else if(wind>=12&&rain<.02&&lv>1)lv++;if(hi!=null&&hi<(cedar?45:52))lv--;lv=Math.max(1,Math.min(4,lv))}
  o[k]={lv,nx,cedar}}
 return {kind:'est',...o}}
const AQW=v=>v<=50?['Good',0]:v<=100?['Moderate',0]:v<=150?['Unhealthy for sensitive groups',1]:v<=200?['Unhealthy',2]:v<=300?['Very unhealthy',2]:['Hazardous',2];

// ---------- what to wear ----------
function wear(X,d){const i=ix(X,d),h=X.w.hourly,a=d==today()?Math.min(20,Math.max(7,Math.floor(nowH()))):7,b=21,o=[],F=[];for(let q=a;q<b;q++)if(h.apparent_temperature[i+q]!=null)F.push([q,h.apparent_temperature[i+q]]);if(!F.length)return o;
 const N=['Heavy coat, hat and gloves','Winter coat','Warm jacket','Light jacket','Long sleeves','T-shirt weather'],lvl=f=>f<20?0:f<35?1:f<48?2:f<60?3:f<70?4:5;
 const lo=F.reduce((m,x)=>x[1]<m[1]?x:m),hi=F.reduce((m,x)=>x[1]>m[1]?x:m),L0=lvl(lo[1]),L1=lvl(hi[1]),first=lvl(F[0][1]);
 if(L1-first>=2){const w=F.find(x=>lvl(x[1])>=L1);o.push([first>3?'shirt':'coat',N[first]+(w&&w[0]>a?' until '+hh(w[0]):''),L1==5?'then t-shirt weather':'then '+N[L1].toLowerCase()])}
 else o.push([L1>3?'shirt':'coat',N[Math.min(L1,first)],'feels '+deg(lo[1])+(deg(lo[1])==deg(hi[1])?'':' to '+deg(hi[1]))]);
 const P0=[];for(let q=a;q<23;q++)P0.push([q,h.precipitation_probability[i+q]??0,h.weather_code[i+q],h.precipitation[i+q]??0]);
 const r=P0.find(x=>x[1]>=50),m=P0.reduce((p,x)=>x[1]>p[1]?x:p);
 if(r){const sn=r[2]>=71&&r[2]<=77||r[2]==85||r[2]==86;o.push(['umb',sn?'Boots for snow':'Umbrella',d==today()&&r[0]<=Math.floor(nowH())?'now, '+m[1]+'%':'from '+hh(r[0])+', '+m[1]+'%'])}else if(m[1]>=30)o.push(['umb','Umbrella, just in case',m[1]+'% at '+hh(m[0])]);else if(P0.some(x=>h.precipitation_probability[i+x[0]]==null&&h.precipitation[i+x[0]]==null))o.push(['umb','Umbrella, just in case','the chance of rain is not known']);
 const U=[];for(let q=a;q<20;q++)if((h.uv_index[i+q]??0)>=3)U.push([q,h.uv_index[i+q]]);
 if(U.length)o.push(['sunny','Sunscreen',span(U[0][0],U[U.length-1][0]+1)+', UV '+Math.round(Math.max(...U.map(x=>x[1])))]);else if(a<17&&(h.uv_index||[]).slice(i+a,i+20).every(x=>x==null)&&BK.burn(X.l||loc,d))o.push(['sunny','Sunscreen if the sun is out','UV is not in this forecast']);
 return o}

// ---------- the road ----------
// how it is to drive in the hours qs of day d: {s: how bad, w: words, z: the worst warning, evac}. away: the car stood in the sun or in a lot, so there is no frost to scrape.
// own: one drive at a time of the person's own, where it matters whether the rain or snow has just begun
function roads(X,d,qs,{away,own}={}){const i=ix(X,d),h=X.w.hourly,v=(n,q)=>h[n]&&h[n][i+q]!=null?h[n][i+q]:null,sum=(a,b)=>{let s=0;for(let q=a;q<b;q++)s+=v('precipitation',q)??0;return s};
 let s=0,k=0,w=v('visibility',qs[0])==null?'No rain or snow likely':'Dry with a clear view',z=null;const evac=d==today()&&DGR.inside()?.evac,fell=q=>{const c=v('weather_code',q)??0;return c>=51&&((v('precipitation',q)??0)>0||(v('precipitation_probability',q)??0)>=50)},starts=own&&!fell(qs[0]-1);
 const up=(n,x,o=0)=>{if(n>s||n==s&&o>k){s=n;w=x;k=o}}; // the last number puts a storm ahead of a reason that is only as bad
 for(const q of qs){const vis=(v('visibility',q)??16093)/1609.34,t=v('temperature_2m',q)??50,c=v('weather_code',q)??0,p=v('precipitation_probability',q)??0,mm=v('precipitation',q)??0;
  if(c==56||c==57||c==66||c==67)up(2,'Freezing rain',4);if(t<=33&&sum(q-8,q+1)>.01)up(2,'Ice possible',2);if(c>=71&&c<=77||c==85||c==86)BK.on(X.w)&&p<50?up(1,'Snow possible',1):up(2,starts?'Snow starting':'Snow falling',own?3:1);if(c==79)up(2,'Sleet',4);if(t<=33&&BK.lost(h,i+q,8))up(1,'Ice possible',2);if((c==45||c==48)&&v('visibility',q)==null)up(1,'Fog possible',1);
  {const no=BK.gone(h,i+q).filter(x=>x!='wind');if(no.length)up(1,BK.miss(no,X.w))}if(vis<.5)up(2,'Dense fog',1);else if(vis<2)up(1,'Fog, '+vis.toFixed(1)+' mi view',1);
  if(c>=95&&(p>=25||mm>0))up(1,'Thunderstorms',5);if(p>=60&&mm>=.05)up(1,'Heavy rain',3);else if(p>=50)up(1,starts?wetWord(c)+' starting':'Wet roads');if((v('wind_gusts_10m',q)??0)>=45)up(1,'Strong gusts',3);
  if(!away&&t<=32&&t-(v('dew_point_2m',q)??t-20)<4)up(1,'Frost on the windshield');const y=danger('car',X,i+q)[0];if(y&&(!z||y[0]>z[0]))z=y}
 if(z&&z[0]<2&&!evac)up(1,z[1],6);return {s,w,z,evac}}

// ---------- everyday jobs ----------
function daily(X,d){const i=ix(X,d),h=X.w.hourly,v=(n,q)=>h[n]&&h[n][i+q]!=null?h[n][i+q]:null,isT=d==today(),now=isT?Math.floor(nowH()):0,aqAt=q=>{const a=X.aq&&X.aq.h;return a?a.us_aqi[a.time.indexOf(h.time[i+q])]??0:0};
 const run=(a,b,ok)=>{let m=null,o=null;for(let q=Math.max(a,now);q<b;q++){if(ok(q)){if(!o)o={a:q,b:q+1};else o.b=q+1;if(!m||o.b-o.a>m.b-m.a)m={...o}}else o=null}return m};
 const sum=(a,b,n='precipitation')=>{let s=0;for(let q=a;q<b;q++)s+=v(n,q)??0;return s},T1=[];
 // the worst warning, lightning or flight ban of an hour for this kind of job, and of a stretch of hours. at: the hours a job is offered for, so a card can't be green while one of them has a warning
 const dz=(id,q)=>danger(id,X,i+q)[0]||null,dzs=(id,a,b)=>{let m=null;for(let q=Math.max(a,now);q<b;q++){const z=dz(id,q);if(z&&(!m||z[0]>m[0]))m=z}return m},safe=(id,q)=>!((dz(id,q)||[0])[0]>1),ins=isT?DGR.inside():null;
 const add=(k,n,s,a,w,at,id='out',no='Not now',gp=at)=>{if(s==0&&gp&&k!='plant'){const m=new Set();for(let q=Math.max(gp.a,now);q<Math.max(gp.b,now+1);q++)BK.gone(h,i+q).forEach(x=>m.add(x));if(m.size){s=1;w=BK.miss([...m],X.w)}}
  const z=(s==0||s==1&&!w.indexOf('The forecast came'))&&at?dzs(id,at.a,Math.max(at.b,isT?now+1:0)):null;if(z){s=z[0];w=z[1];if(s>1)a=no}T1.push({k,n,s,a,w})};
 // the drive: the person's own drive times that fall on this day (drives.js), else 7 to 9 in the morning, or 4 to 7 pm once the morning is over
 {const own=X.w===W?G.DRV.jobs(d):[];if(own.length)T1.push(...own);else{const home=isT&&now>=10,Q=(home?[16,17,18]:[7,8]).filter(q=>q>=now),qs=Q.length?Q:[now],r=roads(X,d,qs,{away:home}),n=!Q.length?'Driving now':home?'Drive home':'Morning drive';
  if(r.evac)add('car',n,1,'Do what officials say','Evacuation');else if(r.z&&r.z[0]>1)add('car',n,2,'Avoid driving',r.z[1]);else add('car',n,r.s,['Clear','Take care','Go slow'][r.s],r.w)}}
 {const r=run(6,23,q=>{const t=v('temperature_2m',q),dw=v('dew_point_2m',q);return t>=58&&t<=78&&dw<62&&(v('precipitation_probability',q)??0)<35&&(v('wind_gusts_10m',q)??0)<28&&aqAt(q)<=100&&safe('window',q)}),zw=dzs('window',6,23);
  const t=v('temperature_2m',Math.max(now,14))??60;add('window','Open windows',r&&r.b-r.a>=2?0:2,r&&r.b-r.a>=2?span(r.a,r.b):'Keep them shut',r&&r.b-r.a>=2?'Fresh and dry':zw?zw[1]:aqAt(14)>100?'The air is poor':t<58?'Too cold outside':t>78?'Hotter outside than in':'Damp or windy',null,'','',r)}
 {const hot=run(8,21,q=>(v('temperature_2m',q)??0)>=77&&(v('uv_index',q)==null?q>=10&&q<18:v('uv_index',q)>=4)),r=best('walk',X,d),ok=q=>{const x=rate('walk',X,i+q);return x&&x[0]<2},find=(a,b)=>{for(let q=a;q<b;q++)if(ok(q))return q;return null};
  if(ins)add('dog','Walk the dog',2,'Not now',ins.why[0]);
  else if(hot){const a=Math.max(6,now),am=a<hot.a&&[...Array(hot.a-a).keys()].every(q=>ok(a+q)),pm=am?null:find(hot.b,22);let e=pm;while(e!=null&&e<22&&ok(e))e++; // the hours after the heat, up to the next danger
   const z=pm!=null&&pm>hot.b?(rate('walk',X,i+hot.b)||[0,[]])[1].find(x=>x[0]==2):pm==null?dzs('walk',Math.max(hot.b,now),22):null;
   add('dog','Walk the dog',am||pm!=null?1:2,am?'Before '+hh(hot.a):pm==null?'Keep it short':e<22?span(pm,e):'After '+hh(pm),z?z[1]+(pm!=null?' before that':''):e!=null&&e<22?((rate('walk',X,i+e)||[0,[]])[1].find(x=>x[0]==2)||[0,'Too hot'])[1]+' after that':'Pavement can burn paws '+span(hot.a,hot.b))}
  else if((!r||r.over)&&isT&&dz('walk',now))add('dog','Walk the dog',dz('walk',now)[0],dz('walk',now)[0]>1?'Not now':'Take care',dz('walk',now)[1]);
  else add('dog','Walk the dog',!r||r.over?0:r.s,!r||r.over?'Any time':r.s==2?'Keep it short':r.all?'Any time':span(r.a,r.b),r&&r.why?r.why:'Pavement is cool enough')}
 {const wet=sum(-24,0)>=.1,r=run(8,20,q=>(v('precipitation_probability',q)??0)<30&&(v('temperature_2m',q)??0)>=45&&(v('is_day',q))&&(v('wind_gusts_10m',q)??0)<30&&!sum(q-6,q)&&(v('apparent_temperature',q)??0)<90&&!dz('yard',q)),t=X.w.daily.temperature_2m_max[dIx(X,d)],zy=dzs('yard',8,20);
  let hy=0;for(let q=Math.max(8,now);q<20;q++)hy=Math.max(hy,v('apparent_temperature',q)??0);
  add('mow','Yard work',!r?2:wet||BK.lost(h,i,24)?1:0,!r?'Skip it':span(r.a,r.b),!r?(zy?zy[1]+(hy>=90&&/Heat/.test(zy[1])?', feels like '+deg(hy):''):hy>=90?'Too hot, feels like '+deg(hy):t<45?'Too cold for the grass':'Wet ground or rain'):wet?'Grass may be wet':BK.lost(h,i,24)?'Yesterday’s rain is not in this forecast':'Dry ground',null,'','',r)}
 {let nx=null;const dy=q=>{const x=addD(d,Math.floor(q/24));return x==addD(today(),1)?'tomorrow':dayDate(x).toLocaleDateString([],{weekday:'long'})};for(let q=Math.max(now,8);q<72&&i+q<h.time.length;q++)if((v('precipitation_probability',q)??0)>=50){nx=q;break}
  if(ins)add('wash','Wash the car',2,'Wait',ins.why[0]);else add('wash','Wash the car',nx==null?0:nx<36?2:1,nx==null?'Good day for it':nx<36?'Wait':'Clean until '+dy(nx),nx==null?(now<8&&[...Array(8-now).keys()].some(q=>(v('precipitation_probability',now+q)??0)>=50)?'Dry from '+hh(8)+' for 3 days':BK.on(X.w)&&h.time.length<i+72?'No rain likely in this forecast':'No rain for 3 days'):wetWord(h.weather_code[i+nx]||0)+' '+(nx<24?'at '+hh(nx):dy(nx)),{a:8,b:20},'out','Wait')}
 {const r=run(16,22,q=>(v('precipitation_probability',q)??0)<35&&(v('wind_gusts_10m',q)??0)<25&&(v('apparent_temperature',q)??50)>=45&&(v('apparent_temperature',q)??50)<=95&&safe('grill',q)),zg=dzs('grill',16,22),hg=v('apparent_temperature',Math.max(18,Math.min(21,now)))??60;
  add('grill','Grill or patio',r?0:2,r?span(r.a,r.b):'Eat inside',r?'Feels '+deg(v('apparent_temperature',Math.min(21,r.a+1))):zg&&zg[0]>1?zg[1]:hg>95?'Feels '+deg(hg)+' at dinner':(v('apparent_temperature',18)??60)<45?'Feels '+deg(v('apparent_temperature',18)??0)+' at dinner':'Rain or wind at dinner',r,'grill')}
 {const r=run(8,19,q=>(v('precipitation_probability',q)??0)<25&&(v('relative_humidity_2m',q)??80)<68&&(v('temperature_2m',q)??0)>=48&&(v('wind_gusts_10m',q)??0)<32&&safe('line',q)),zl=dzs('line',8,19);
  add('shirt','Dry laundry outside',r&&r.b-r.a>=3?0:2,r&&r.b-r.a>=3?span(r.a,r.b):'Use the dryer',r&&r.b-r.a>=3?((v('wind_speed_10m',r.a)??0)>=6?'Dry air and a breeze':'Dry air'):zl&&zl[0]>1?zl[1]:'Too damp or cold',r,'line','Use the dryer')}
 {let mn=[99,0];const dawn=isT&&now<9; // before 9 am the frost that matters is this morning's
  for(let q=dawn?now:18;q<(dawn?10:33)&&i+q<h.time.length;q++){const t=v('temperature_2m',q);if(t!=null&&t<mn[0])mn=[t,q]}const tn=dawn?'this morning':'tonight';const was=BK.lost(h,i,24)?1:sum(-72,0),nxt=sum(0,48),t=X.w.daily.temperature_2m_max[dIx(X,d)];
  const fz=DGR.of(X.l||loc).list.find(a=>/^(Hard Freeze|Freeze|Frost)( Warning| Advisory| Watch)$/.test(a.event)&&Date.parse(a.onset||0)<hourMs(X.w,i)+(dawn?10:33)*36e5&&(a.open||Date.parse(a.ends||a.expires)>hourMs(X.w,i)+(dawn?now:18)*36e5));
  if(fz&&mn[0]>28)add('plant','Garden',1,mn[0]<=32?'Freeze '+tn:'Frost possible',fz.event+', cover plants');
  else if(mn[0]<=36)add('plant','Garden',mn[0]<=28?2:1,mn[0]<=28?'Hard freeze':mn[0]<=32?'Freeze '+tn:'Frost possible',deg(mn[0])+' around '+hh(mn[1])+', cover plants');
  else add('plant','Garden',0,was<.25&&nxt<.1&&t>=72?'Water today':'Nothing to do',was<.25&&nxt<.1&&t>=72?i>=72?'Dry for days':'No rain since yesterday':nxt>=.1?'Rain will water it':'No frost '+tn,was<.25&&nxt<.1&&t>=72?{a:8,b:20}:null,'line')}
 return T1}

// ---------- page state ----------
let sel=null,auto=0,cur=null,openWk=0,allPlans=0,busy=0;
const A0=5,A1=23,NH=A1-A0;// the hours on the day board
const px=h=>(h-A0)/NH*100;
const has1=k=>{if(!ACT)readAll();return ACT.sp.some(x=>spec(x.id)[k])},sprays=d=>todays(d).some(x=>spec(x.id).spray);
const todays=d=>ACT.sp.filter(x=>x.d.includes(wd(d)));
const mark=(s,t)=>`<i class="dot s${s}" ${t?`role="img" aria-label="${t}"`:'aria-hidden="true"'}></i>`;
const btn=(act,html,cls='',extra='')=>`<button type="button" class="${cls}" data-do="${esc(act)}" ${extra}>${html}</button>`;
const inf=k=>`<button type="button" class="inf" data-do="info ${k}" aria-label="About this"><svg class="ic" aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v5.500M12 7.500h.01"/></svg></button>`;

function strip(X){const D=X.w.daily,ds=D.time.map((t,k)=>[t,k]).filter(([t])=>t>=today());
 return `<div class="ds" role="group" aria-label="Pick a day">${ds.map(([t,k])=>{const n=items(t).length,sp=todays(t),r=sp.length?Math.min(...sp.map(x=>(best(x.id,X,t,x.t)||{s:3}).s)):3,on=t==sel;
  return `<button type="button" data-do="act day ${t}" data-k="d${t}" aria-pressed="${on}" aria-label="${esc(dname(t,1))}, ${WC(D.weather_code[k])[1]}, high ${deg(D.temperature_2m_max[k])}${n?', '+n+(n>1?' plans':' plan'):''}${r<2?', '+(r?'fair':'good')+' for your sports':''}"><small>${t==today()?'Today':dayDate(t).toLocaleDateString([], {weekday:'short'})}</small><b>${+t.slice(8)}</b>${wi(D.weather_code[k],1,24,0)}<span>${D.temperature_2m_max[k]==null?'':deg(D.temperature_2m_max[k])}</span><em>${r<2?mark(r):''}${n?`<i class="pl">${n}</i>`:''}</em></button>`}).join('')}</div>`}

// the flight bans of a day, for someone who flies: 'No drone flights 12pm to 5pm, because of a TFR.'
function bans(X){if(!todays(sel).some(x=>spec(x.id).fly))return '';const i=ix(X,sel),R=[];for(let q=0;q<24;q++){const t=hourMs(X.w,i+q);if(t+36e5<=Date.now()||!danger('drone',X,i+q).some(x=>x[0]==2&&/TFR/.test(x[1])))continue;const m=R[R.length-1];if(m&&m.b==q)m.b=q+1;else R.push({a:q,b:q+1})}
 const a=airNow(loc,pin&&pinFor===loc?pin:{lat:loc.lat,lng:loc.lon}),us=TFR.look({lat:loc.lat,lng:loc.lon}).us;
 return (R.length?` No drone flights ${R.map(m=>span(m.a,m.b)).join(' or ')}, because of a flight ban (TFR).`:'')+(!us?'':!a?' The airspace for your drone is not checked yet: open the Drone tab.':AIRS.st!='ok'&&a.st<2?' The airspace for your drone could not be checked.':a.need&&a.st<2?' Your drone needs FAA approval here.':'')}
// the headline: how the day looks for what they do, in one sentence. In a storm it says to stay inside first
function head(X){const sp=todays(sel),ins=sel==today()?DGR.inside():null,hard=sel==today()&&!ins?DGR.hard():null,o=best('out',X,sel);let t,s='',hrs='';
 if(sp.length){const R=sp.map(x=>({n:spec(x.id).n,x,r:best(x.id,X,sel,x.t)})).filter(x=>x.r&&!x.r.over).sort((a,b)=>a.r.s-b.r.s||(b.r.b-b.r.a)-(a.r.b-a.r.a)),g=R.filter(x=>x.r.s==0),f=R.filter(x=>x.r.s==1),join=a=>a.length<3?a.join(' and '):a.slice(0,-1).join(', ')+' and '+a[a.length-1];
  const low=n=>n[0].toLowerCase()+n.slice(1);
  if(!R.length)t='Your sports are done for today';else if(g.length==1)t=`${g[0].n}: ${g[0].r.all?'good '+tell(g[0].r,g[0].x.t).toLowerCase():'best '+span(g[0].r.a,g[0].r.b)}`;else if(g.length)t=`Good for ${join(g.slice(0,3).map(x=>low(x.n)))}`;
  else if(f.length)t=`Fair for ${join(f.slice(0,2).map(x=>low(x.n)))}`;else t='Not a day for your sports';
  const bad=R.filter(x=>x.r.s==2);if(!g.length&&f.length){hrs=f[0].r.a!=null?span(f[0].r.a,f[0].r.b):'';s=f[0].r.why+'.'}else if(bad.length)s=`${g.length?'Skip '+join(bad.slice(0,2).map(x=>low(x.n)))+': ':''}${bad[0].r.why}.`;else if(g.length>1)s=`Best ${span(g[0].r.a,g[0].r.b)} for ${low(g[0].n)}.`}
 else if(!o||o.over)t='The day is nearly over';else if(o.s==0)t=o.all?'Good outside all day':`Best outside ${span(o.a,o.b)}`;else if(o.s==1){t=o.all?'A fair day outside':`Fair outside ${span(o.a,o.b)}`;s=o.why+'.'}else{t='A rough day outside';s=o.why+'.'}
 if(ins&&ins.evac){t='Evacuation: do what local officials say';s=ins.why.join(', ')+'. '}
 else if(hard){t=`${hard.event} ${hard.span}`;s='Not a time to be outdoors. '}
 else if(ins){const g=t;t=ins.until?`Stay inside until ${ins.until}`:'Stay inside for now';s=ins.why.join(', ')+'. '+(/^(A rough|Not a day|Your sports|The day)/.test(g)?'':`${ins.until?'After that':'Later'}: ${low1(g)}${hrs?', '+hrs:''}. `)+(/^(Fair|Not|A rough|A fair)/.test(g)?s:'')}
 else if(hrs)s=hrs[0].toUpperCase()+hrs.slice(1)+'. '+s;
 {const f=dayFall(X.w,sel);if(f.snow>=.5)s+=`${s&&!s.endsWith(' ')?' ':''}About ${snowU(f.snow)} of snow${sel==today()?' today':''}. `}
 if(!ins&&!hard){s+=bans(X);if(sprays(sel)){const a=FIELD.air(X,sel);if(a)s+=(s&&!s.endsWith(' ')?' ':'')+a}}
 const it=items(sel).filter(x=>!x.all&&(sel!=today()||x.m1/60>nowH())),w=it.map(x=>[x,wxFor(x,sel)]).find(([,w])=>w.s==2||w.p>=60);
 if(w)s+=` ${esc(w[0].t)} at ${at2(sel,w[0].m0)}: ${w[1].why||w[1].p+'% chance of '+(w[1].wet||'rain')}.`;
 return `<div class="ah"><div class="hh"><h2>${dname(sel,1)}</h2>${inf('board')}</div><p class="av">${esc(t)}</p>${s?`<p class="as">${s.trim()}</p>`:''}${ins||hard?'':`<ul class="wr" aria-label="What to wear">${wear(X,sel).map(([k,a,b])=>`<li>${ic(k,20)}<span><b>${a}</b> <small>${b}</small></span></li>`).join('')}</ul>`}</div>`}
const low1=t=>t[0].toLowerCase()+t.slice(1);

// the day board: temperature, rain, wind, your sports and your plans on one time line. The left column reads out the hour under the line.
function board(X){const i=ix(X,sel),h=X.w.hourly,D=X.w.daily,k=dIx(X,sel),H=Array.from({length:NH},(_,j)=>A0+j),v=(n,q)=>h[n][i+q],isT=sel==today(),nw=isT?nowH():-1;
 const sr=D.sunrise[k],ss=D.sunset[k],hr=t=>+t.slice(11,13)+ +t.slice(14,16)/60,a=sr?Math.max(0,Math.min(100,px(hr(sr)))):0,b=ss?Math.max(0,Math.min(100,px(hr(ss)))):100;
 const Tm=H.map(q=>v('temperature_2m',q)??null),Tk=Tm.map((t,j)=>t==null?-1:j).filter(j=>j>=0),mx=Math.max(...Tk.map(j=>Tm[j])),mn=Math.min(...Tk.map(j=>Tm[j])),y=t=>14+(mx-t)/((mx-mn)||1)*20,c=j=>(j+.5)/NH*180;
 const line=Tk.map((j,n)=>(n?'L':'M')+c(j).toFixed(1)+' '+y(Tm[j]).toFixed(1)).join(''),hiJ=Tm.indexOf(mx),loJ=Tm.indexOf(mn),tag=(j,t,cl)=>`<span class="tg ${cl}" style="left:${Math.max(6,Math.min(94,(j+.5)/NH*100))}%;top:${y(t)/50*100}%">${deg(t)}</span>`;
 const Rn=H.map(q=>v('precipitation_probability',q)??0),wet=Rn.some(p=>p>=10),norain=H.every(q=>v('precipitation_probability',q)==null&&v('precipitation',q)==null),Wn=H.map(q=>v('wind_speed_10m',q)??0),Gn=H.map(q=>v('wind_gusts_10m',q)??0),wm=Math.max(20,...Gn);
 const rows=[];let r=1;const row=(cl,g,p,ex='')=>{rows.push(`<div class="bg ${cl}" style="grid-row:${r}" ${ex}>${g}</div><div class="bp ${cl}" style="grid-row:${r}">${p}</div>`);r++};
 row('hrs','<b data-g="time"></b>',H.map((q,j)=>(q-A0)%3==1?`<span style="left:${(j+.5)/NH*100}%">${SET.clock=='24'?pad(q):q==6?'6am':q==12?'12pm':q%12}</span>`:'').join(''));
 row('sky','<span data-g="sky"></span>',H.map((q,j)=>(q-A0)%3==1&&Tm[j]!=null?`<span style="left:${(j+.5)/NH*100}%">${wi(v('weather_code',q),v('is_day',q),24,0)}</span>`:'').join(''));
 row('tmp','<small>Temp</small><b data-g="t"></b><small data-g="f"></small>',`<svg viewBox="0 0 180 50" preserveAspectRatio="none" aria-hidden="true"><path class="ar" d="${line}L${c(Tk[Tk.length-1])} 50L${c(Tk[0])} 50Z"/><path class="ln" d="${line}"/></svg>${tag(hiJ,mx,'hi')}${loJ!=hiJ?tag(loJ,mn,'lo'):''}`);
 row('rn',`<small>${dayFall(X.w,sel).snow>=.05?'Snow':'Rain'}</small><b data-g="p"></b><small data-g="mm"></small>`,wet?H.map((q,j)=>`<i style="height:${Math.max(0,Rn[j])}%"></i>`).join(''):`<span class="no">${norain?'The chance is not known':'No rain expected'}</span>`);
 row('wn',`<small>Wind</small><b data-g="w"></b><small data-g="gu"></small>`,H.map((q,j)=>`<i style="height:${Gn[j]/wm*100}%"><b style="height:${Gn[j]?Math.min(100,Wn[j]/Gn[j]*100):0}%"></b></i>`).join(''));
 const L=ACT.sp.length?todays(sel):[{id:'out',t:'any'}],hot=L.map(x=>x.id).filter(HEAT.on);
 L.forEach(x=>{const R=H.map(q=>rate(x.id,X,i+q,x.t=='eve')),[,ta,tb]=TIMES[x.t],o=best(x.id,X,sel,x.t),runs=[];R.forEach((q,j)=>{const s=q?q[0]:2,m=runs[runs.length-1],inn=H[j]>=ta&&H[j]<tb&&(!isT||H[j]>=Math.floor(nw));if(m&&m.s==s&&m.in==inn)m.b=j+1;else runs.push({s,a:j,b:j+1,in:inn})});
  row('ln2',btn('act sport '+encodeURIComponent(x.id),icon(x.id,22)+`<span>${esc(spec(x.id).n).replace(/(skate|snow)(board)/i,'$1\u00ad$2')}</span>`,'lnb',`data-g="s" data-id="${esc(x.id)}" data-t2="${x.t}" aria-label="${esc(spec(x.id).n)}: ${esc(tell(o,x.t))}. Details"`),
   `<span class="vt">${o&&!o.over&&o.s<3?mark(o.s,WORD[o.s]):''}${esc(tell(o,x.t))}</span><div class="tk" aria-hidden="true">${runs.map(m=>`<i class="s${m.s}${m.in?'':' dim'}" style="left:${m.a/NH*100}%;width:${(m.b-m.a)/NH*100}%"></i>`).join('')}</div>`);
  if(hot.length&&x.id==hot[hot.length-1]){const z=HEAT.row(X,i+A0,NH,hot);row('htl',z.g,z.p)}});
 const it=items(sel),tm=it.filter(x=>!x.all);
 if(it.length)row('ln2 pls',`<span class="lnb">${ic('cal',22)}<span>Plans</span></span>`,`<span class="vt">${esc(it.length==1?it[0].t+(it[0].all?', all day':', '+at2(sel,it[0].m0)):it.length+' plans, first '+(tm[0]?at2(sel,tm[0].m0):'all day'))}</span><div class="tk" aria-hidden="true">${tm.map(x=>{const p=Math.max(0,px(x.m0/60)),q=Math.min(100,px(x.m1/60));return q<=0||p>=100?'':`<i class="pe" style="left:${p}%;width:${Math.max(2.500,q-p)}%"></i>`}).join('')}</div>`);
 const night=(l,w)=>w>0?`<i class="nt" style="left:${l}%;width:${w}%"></i>`:'';
 return `<div class="p bd"><div class="bgrid"><div class="bo" style="grid-row:1/span ${r-1}">${night(0,a)}${night(b,100-b)}<i class="cu"></i></div>${rows.join('')}
  <div class="bh" style="grid-row:1/span ${r-1}"></div></div>
  <label class="sr" for="actR">Hour of the day</label><input class="sr" type="range" id="actR" min="${A0}" max="${A1-1}" step="1">
  ${ACT.sp.length?'':`<div class="empt"><div class="ei">${['soccer','tennis','run','bike','golf','board','fish','drone'].map(k=>ic(k,26)).join('')}</div><p>Pick what you play and when. Only those sports will show, each with its best hours.</p>${btn('act sports',"Choose your sports",'btn')}</div>`}
  <div class="bf"><span class="lg"><i class="s0"></i>Good</span><span class="lg"><i class="s1"></i>Fair</span><span class="lg"><i class="s2"></i>Poor</span><span class="sp"></span>${ACT.sp.length?btn('act sports','Edit sports','lk2'):''}</div></div>`}
// moves the reading line and fills the left column; nothing else is redrawn
function read(h){const X=here(),el=$('acts'),i=ix(X,sel);if(i<0)return;cur=h=Math.max(A0,Math.min(A1-1,h));const w=X.w.hourly,v=n=>w[n]?w[n][i+h]:null,g=(k,t)=>{const e=el.querySelector(`[data-g="${k}"]`);if(e)e.textContent=t},c=el.querySelector('.cu');if(!c)return;
 c.style.left=(h-A0+.5)/NH*100+'%';g('time',hh(h));if(v('temperature_2m')==null){g('sky','Not in this forecast');['t','f','p','mm','w','gu'].forEach(k=>g(k,''));el.querySelectorAll('[data-g="s"]').forEach(b=>b.dataset.s=2);const r=$('actR');if(r){r.value=h;r.setAttribute('aria-valuetext',hh(h)+': not in this forecast')}return}g('sky',WC(v('weather_code'),v('is_day'))[1]);g('t',deg(v('temperature_2m')));g('f','feels '+deg(v('apparent_temperature')));g('p',pct(v('precipitation_probability')));g('mm',fallS(fallen(w,i+h,i+h+1))[0]||'');g('w',spdU(v('wind_speed_10m')));g('gu','gusts '+spd(v('wind_gusts_10m')));
 el.querySelectorAll('[data-g="s"]').forEach(b=>{const r=rate(b.dataset.id,X,i+h,b.dataset.t2=='eve');b.dataset.s=r?r[0]:2});
 const heat=HEAT.read(el,X,i+h),r=$('actR');if(r){r.value=h;r.setAttribute('aria-valuetext',`${hh(h)}: ${deg(v('temperature_2m'))}, ${WC(v('weather_code'),v('is_day'))[1]}, ${v('precipitation_probability')==null?'chance of rain unknown':v('precipitation_probability')+'% chance of '+wetWord(v('weather_code')||0).toLowerCase()}, wind ${spdU(v('wind_speed_10m'))}${heat}`)}}

// your week: one mark per sport and day, so the best day stands out
function week(X){if(!ACT.sp.length)return '';const ds=X.w.daily.time.filter(t=>t>=today()&&has(X,t)).slice(0,7);let pick=null;
 const rows=ACT.sp.map(x=>{let top=null;const cells=ds.map(t=>{if(!x.d.includes(wd(t)))return `<td class="nop"><span class="sr">Not a day you play</span></td>`;const r=best(x.id,X,t,x.t);if(!r||r.over)return '<td class="nop"><span class="sr">Over</span></td>';
   if(r.s==0&&(!top||r.b-r.a>top.r.b-top.r.a))top={t,r};
   return `<td class="${t==sel?'on':''}">${btn('act day '+t,mark(r.s)+`<small>${r.s<2?hh(Math.ceil(r.a)).replace(':00','h'):''}</small>`,'',`data-k="w${esc(x.id)}${t}" aria-label="${esc(spec(x.id).n)}, ${dname(t,1)}: ${WORD[r.s]}, ${esc(tell(r,x.t))}"`)}</td>`}).join('');
  if(top&&(!pick||top.r.b-top.r.a>pick.r.b-pick.r.a))pick={...top,x};
  return `<tr><th scope="row">${btn('act sport '+encodeURIComponent(x.id),icon(x.id,20)+`<span>${esc(spec(x.id).n)}</span>`,'','aria-label="'+esc(spec(x.id).n)+' details"')}</th>${cells}</tr>`}).join('');
 return `<section class="ac wk"><h2>Your week</h2>${pick?`<p class="asub">Best day: ${esc(spec(pick.x.id).n.toLowerCase())} ${dname(pick.t).split(',')[0].toLowerCase()==='today'?'today':esc(dname(pick.t).split(',')[0]=='Tomorrow'?'tomorrow':dayDate(pick.t).toLocaleDateString([], {weekday:'long'}))}, ${tell(pick.r,pick.x.t).toLowerCase()}.</p>`:''}<div class="p"><table class="wt"><thead><tr><td></td>${ds.map(t=>`<th scope="col" class="${t==sel?'on':''}">${(w=>t==today()?`<span class="w1">Today</span><span class="w2">${w}</span>`:w)(dayDate(t).toLocaleDateString([], {weekday:'short'}))}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div></section>`}

function planRow(it,d){const w=wxFor(it,d),place=it.src=='cal'?first(it.loc):it.at&&fkey(it.at)!=fkey(loc)?it.at.name:it.loc,ff=fcFor(it);let r='',ad='';
 if(w.wait)r='<small>Loading its forecast…</small>';
 else if(w.bad)r='<small>Its forecast did not load</small>';
 else if(w.far){const n=normal(it.at,d),op=addD(d,-15);r=n?`<span class="pw">${DROP}${n.r==null?'':(+n.r||0)+'%'}</span><b>${deg(n.h)} <small>${deg(n.l)}</small></b>`:'';ad=`<small class="fa">${n?'Usual for the date. ':''}${w.bk&&op<=today()?'The backup forecast does not reach this day.':`Forecast opens ${op<=today()?'soon':dname(op)}.`}</small>`}
 else{const a=deg(w.lo),b=deg(w.hi);r=`${wi(w.c,w.day,26,1)}<span class="pw">${DROP}${pct(w.p)}</span><b>${a==b?b:b+` <small>${a}</small>`}</b>`;
  const t=w.why||(w.p>=40?'Bring an umbrella':w.fe<40?'Feels like '+deg(w.fe)+', dress warm':'');if(t)ad=`<small class="fa">${mark(w.s)}${esc(t)}</small>`;if(w.nw)ad+=`<small class="ff">${w.nw}</small>`}
 return btn(`act item ${it.src} ${d} ${encodeURIComponent(it.id)}`,`${it.k?icon(it.k,22):ic(it.src=='cal'?'cal':'pin',22)}<span class="pn"><b>${esc(it.t)}</b><small>${it.all?'All day':at2(d,it.m0)+(it.m1!=1440?' to '+at2(d,it.m1):'')}${place?', '+esc(place):''}${it.rep?', weekly':''}</small>${ff?`<small class="ff">Forecast for ${esc(ff)}</small>`:''}${ad}</span><span class="px2">${r}</span>`,'pr2')}
// on the website a linked Google Calendar needs a tap to update, so the tap is offered once its copy is a day old
const gOld=()=>{const c=GC();return c&&G.GCAL.on()&&(c.out||!G.GCAL.live()&&Date.now()-c.at>864e5)};
function plans(){const out=[];let n=0,more=0;const lim=allPlans?60:6,t=today(),end=allPlans?120:35;
 for(let q=0;q<end&&n<lim+1;q++){const d=addD(t,q),it=items(d).filter(x=>q||x.all||x.m1/60>nowH());if(!it.length)continue;const show=it.slice(0,allPlans?20:Math.max(0,Math.min(4,lim-n)));more+=it.length-show.length;n+=it.length;if(show.length)out.push(`<div class="pd"><h3>${dname(d)}</h3>${show.map(x=>planRow(x,d)).join('')}</div>`)}
 const later=PLANS.filter(p=>!p.rep&&p.d>addD(t,end-1)).length;
 return `<section class="ac pls"><div class="hh"><h2>Plans</h2>${inf('plans')}</div><div class="p">${out.length?out.join(''):`<p class="pe0">Add a game, trip or cookout, or link your calendar. Each one shows the weather for its own time and place.</p>`}
  <div class="pa">${btn('act add',ic('plus',18)+'Add a plan','bt2')}${btn('act cal',ic('cal',18)+(CAL.list.length?'Calendar':'Link a calendar'),'bt2')}${gOld()?btn('act goog','Update Google Calendar','lk2'):''}${more||later||allPlans?btn('act more',allPlans?'Show fewer':'Show '+(more+later)+' more','lk2'):''}</div></div></section>`}

function air(X){const p=pollen(X,sel,loc),a=X.aq&&X.aq.h,js=a?a.time.map((t,j)=>t.startsWith(sel)&&(+t.slice(11,13)>=7&&+t.slice(11,13)<=21)?j:-1).filter(j=>j>=0):[],mx=n=>{const q=js.map(j=>a[n]?a[n][j]:null).filter(v=>v!=null);return q.length?Math.max(...q):null};
 const w=k=>!ACT.al.length||ACT.al.includes(k),aq=mx('us_aqi'),pm=mx('pm2_5'),oz=mx('ozone'),du=mx('dust'),rows=[],tips=[];
 const lvl=(n,k,lv,t,s)=>rows.push(`<div class="al" role="listitem"><span class="an">${ic(k,20)}${n}</span><span class="lv" aria-hidden="true">${[1,2,3,4].map(q=>`<i class="${q<=lv?'on l'+lv:''}"></i>`).join('')}</span><span class="at"><b>${t}</b>${s?`<small>${s}</small>`:''}</span></div>`);
 for(const [k,n] of [['tree','Tree'],['grass','Grass'],['weed','Weeds']])if(w(k)){const x=p[k];if(p.kind=='no'||!x&&!p.none)continue;
  if(!x){continue}
  lvl(p[k].cedar?'Cedar':n,k,x.lv,PN[x.lv],x.v!=null?x.v+' grains/m³':x.lv?'':x.nx?'starts '+dayDate(x.nx).toLocaleDateString([], {month:'short',day:'numeric'}):'');if(x.lv>=3)tips.push(n.toLowerCase())}
 const o3=oz==null?null:oz<100?1:oz<140?2:oz<180?3:4,dl=du==null?null:du<50?0:du<100?1:du<200?2:du<400?3:4,pl=pm==null?null:pm<9.1?1:pm<35.5?2:pm<55.5?3:4;
 if(w('smoke')&&pl!=null)lvl('Smoke and haze','smoke',pl,['','Low','Moderate','High','Very high'][pl],pm.toFixed(0)+' µg/m³');
 if(w('smoke')&&o3!=null)lvl('Ozone','sunny',o3,['','Low','Moderate','High','Very high'][o3],Math.round(oz)+' µg/m³');
 if(ACT.al.includes('dust')&&dl!=null||dl>=2)lvl('Dust','window',dl,PN[dl],Math.round(du)+' µg/m³');
 const q=aq==null?null:AQW(aq);
 return `<section class="ac air"><div class="hh"><h2>Allergies and air</h2>${inf(p.kind=='real'?'pollen':p.kind=='est'?'season':'nopollen')}</div><div class="p">
  <div class="aq">${aq==null?`<p class="pe0">${sel>addD(today(),4)?'The air quality forecast reaches 5 days ahead.':X.aq===undefined?'Loading air quality…':'Air quality did not load.'}</p>`:`<div><b class="big">${Math.round(aq)}</b><span>${q[1]?mark(q[1]):''}${q[0]} air<small>highest of the day</small></span></div><div class="aqb" aria-hidden="true"><i style="left:${Math.min(100,aq/300*100)}%"></i></div>`}</div>
  <div class="list" role="list">${rows.join('')}</div>
  <p class="af">${p.kind=='est'?'Pollen is a season estimate, not a count. ':p.kind=='no'&&X.aq===undefined?'':p.kind=='no'?'No free pollen data for this place. ':p.none?'Pollen reaches 4 days ahead. ':''}${tips.length?'Shower and change after being out, and keep windows shut at midday.':''}</p>
  <div class="pa">${btn('act allergy',ACT.al.length?'Change what you track':'Pick what bothers you','lk2')}</div></div></section>`}

const every=X=>`<section class="ac ev"><div class="hh"><h2>Everyday</h2>${btn('drive edit',G.DRV.list().length?'Edit drive times':'Set your drive times','lk2')}</div><div class="tiles">${daily(X,sel).map(x=>`<div class="tl"><span class="th">${ic(x.k,20)}${x.n}</span><b>${mark(x.s,WORD[x.s])}${esc(x.a)}</b><small>${esc(x.w)}</small></div>`).join('')}</div></section>`;

// the sun, moon and stars: golden hour, how dark and clear the night is, and sunrise and sunset for the week
const inZone=t=>t&&!isNaN(t)?t.toLocaleTimeString([], {timeZone:W.timezone,hour:'numeric',minute:'2-digit',...(SET.clock=='24'?{hourCycle:'h23'}:{hour12:true})}).toLowerCase():'none';
function moonArt(ph,sz){const r=10,k=Math.cos(2*Math.PI*ph),w=ph<=.5,x=Math.abs(k)*r;return `<svg width="${sz}" height="${sz}" viewBox="0 0 24 24" aria-hidden="true" class="mo"><circle cx="12" cy="12" r="${r}" fill="var(--track)" stroke="var(--mut)" stroke-width=".8"/><path fill="var(--tx)" d="M12 2A${r} ${r} 0 0 ${w?1:0} 12 22A${x.toFixed(2)} ${r} 0 0 ${(k>0)==w?0:1} 12 2Z"/></svg>`}
function light(X){const D=X.w.daily,k=dIx(X,sel),i=ix(X,sel),h=X.w.hourly,ks=D.time.map((_,j)=>j).filter(j=>D.time[j]>=today()).slice(0,7);
 const pc=t=>t?(+t.slice(11,13)*60+ +t.slice(14,16))/14.4:null,len=j=>D.daylight_duration&&D.daylight_duration[j]!=null?D.daylight_duration[j]*1e3:D.sunrise[j]&&D.sunset[j]?new Date(D.sunset[j])-new Date(D.sunrise[j]):null,hm=ms=>{const t=Math.round(ms/6e4);return Math.floor(t/60)+'h '+t%60+'m'};
 let gold='',star='';
 if(G.SunCalc){const noon=new Date(Date.parse(sel+'T12:00Z')-(W.utc_offset_seconds||0)*1e3),t=SunCalc.getTimes(noon,loc.lat,loc.lon),m=SunCalc.getMoonIllumination(new Date(+noon+36e6)),lit=Math.round(m.fraction*100),nm=m.phase<.03||m.phase>.97?'New moon':m.phase<.22?'Waxing crescent':m.phase<.28?'First quarter':m.phase<.47?'Waxing gibbous':m.phase<.53?'Full moon':m.phase<.72?'Waning gibbous':m.phase<.78?'Last quarter':'Waning crescent';
  let cl=[];for(let q=20;q<27;q++)if(h.is_day[i+q]===0&&h.cloud_cover[i+q]!=null)cl.push(h.cloud_cover[i+q]);const c=cl.length?cl.reduce((a,b)=>a+b,0)/cl.length:null,s=c==null?null:c<30?(lit>70?1:0):c<65?1:2;
  let full=0;for(let q=1;q<31;q++){const a=SunCalc.getMoonIllumination(new Date(+noon+q*864e5)).phase,b=SunCalc.getMoonIllumination(new Date(+noon+(q+1)*864e5)).phase;if(a<.5&&b>=.5){full=q+(.5-a>b-.5?1:0);break}}
  gold=`<div class="tl"><span class="th">${ic('sunny',20)}Golden hour</span><b>${inZone(t.goldenHour)}</b><small>until sunset at ${D.sunset[k]?tf(D.sunset[k]):'none'}. Morning: until ${inZone(t.goldenHourEnd)}</small></div>`;
  star=`<div class="tl"><span class="th">${moonArt(m.phase,20)}Moon</span><b>${nm}</b><small>${lit}% lit. ${m.phase>.47&&m.phase<.53?'':full?'Full '+dname(addD(sel,full)):''}</small></div><div class="tl"><span class="th">${ic('own',20)}Stargazing</span><b>${s==null?'No forecast':mark(s,WORD[s])+['Clear and dark','Some stars','Cloudy'][s]}</b><small>${s==null?'':Math.round(c)+'% cloud after dark'+(lit>70&&s<2?', bright moon':'')}</small></div>`}
 const rows=ks.map(j=>{const r=D.sunrise[j],s=D.sunset[j],a=pc(r),b=pc(s),L=len(j),dn=dayDate(D.time[j]),fill=L!=null&&L>=86e6?'left:0;right:0':a!=null&&b!=null&&b>a&&L!==0?`left:${a}%;right:${100-b}%`:'';
  return `<div class="sun7" role="listitem"><span class="d">${D.time[j]==today()?'Today':dn.toLocaleDateString([], {weekday:'short'})+' '+dn.getDate()}</span><span><span class="sr">Sunrise </span>${r&&L!==0?tf(r):'none'}</span><div class="rg" aria-hidden="true">${fill?`<i style="${fill}"></i>`:''}${D.time[j]==today()?`<b style="left:${pc(W.current.time)}%"></b>`:''}</div><span class="e"><span class="sr">Sunset </span>${s&&L!==0?tf(s):'none'}</span><span class="l"><span class="sr">Daylight </span>${L==null?'':hm(L)}</span></div>`}).join('');
 const L0=len(ks[0]),L1=len(ks[ks.length-1]),per=L0!=null&&L1!=null&&ks.length>1?(L1-L0)/(ks.length-1)/1e3:null,note=per==null?'':Math.abs(per)<30?'Daylight stays about the same all week.':`Days get ${per>0?'longer':'shorter'} by about ${Math.abs(per)<90?Math.round(Math.abs(per))+' seconds':Math.round(Math.abs(per)/60)+' minutes'} a day this week.`;
 return `<section class="ac li"><h2>Daylight and night sky</h2><div class="tiles t3">${gold}${star}</div><div class="p sunp"><div class="list" role="list"><div class="sun7 h" aria-hidden="true"><span></span><span>Sunrise</span><span></span><span class="e">Sunset</span><span class="l">Daylight</span></div>${rows}</div>${note?`<p class="sun7n">${note}</p>`:''}</div></section>`}

// is drone flying one of the sports, or a plan in the next days? Then the FAA's list of flight bans is loaded here too
function flies(){if(!ACT)readAll();return ACT.sp.some(x=>spec(x.id).fly)||!!W&&[0,1,2].some(n=>items(addD(today(),n)).some(x=>x.k=='drone'))}
function render(){const el=$('acts');if(!el)return;if(!W||!W.hourly)return;if(!ACT)readAll();
 if(flies())TFR.load();const X=here(),ds=W.daily.time;const dg=DGR.inside()||DGR.hard();if(!sel||sel<today()||!ds.includes(sel)||!has(X,sel)||auto&&dg){auto=0;sel=today();cur=null;if(nowH()>=22&&has(X,addD(sel,1))&&!dg){auto=1;sel=addD(sel,1)}} // late in the evening it opens on tomorrow, and a danger that turns up then brings it back to today
 
 const f=document.activeElement,fk=f&&el.contains(f)?f.dataset.k||f.dataset.do||f.id:'',old=el.querySelector('.ds'),sx=old?old.scrollLeft:null;
 el.innerHTML=strip(X)+head(X)+board(X)+`<div class="acols"><div class="acol">${week(X)}${every(X)}${FIELD.card()}${light(X)}</div><div class="acol">${plans()}${air(X)}</div></div>`;
 if(cur==null)cur=sel==today()?Math.floor(nowH()):(b=>b&&b.a!=null?Math.ceil(b.a):12)(best(ACT.sp.length&&todays(sel)[0]?todays(sel)[0].id:'out',X,sel));
 read(cur);wire();
 const nd=el.querySelector('.ds'),on=nd.querySelector('[aria-pressed=true]');if(sx!=null)nd.scrollLeft=sx;if(on&&(on.offsetLeft<nd.scrollLeft||on.offsetLeft+on.offsetWidth>nd.scrollLeft+nd.clientWidth))nd.scrollLeft=on.offsetLeft-16;
 if(fk){const b=[...el.querySelectorAll('[data-k],[data-do],#actR')].find(x=>(x.dataset.k||x.dataset.do||x.id)==fk);if(b)b.focus({preventScroll:true})}}
// drag or tap anywhere on the board to read an hour; the hidden slider does the same from the keyboard
function wire(){const z=$('acts').querySelector('.bh');if(!z)return;let dn=0;const go=e=>{const r=z.getBoundingClientRect(),h=Math.floor(A0+(e.clientX-r.left)/r.width*NH);if(h!==cur)read(h)};
 z.onpointerdown=e=>{dn=1;try{z.setPointerCapture(e.pointerId)}catch(x){}go(e)};z.onpointermove=e=>{if(dn||e.pointerType=='mouse')go(e)};z.onpointerup=z.onpointercancel=()=>dn=0;$('actR').oninput=e=>read(+e.target.value)}

// ---------- sheets ----------
const DN=['S','M','T','W','T','F','S'],DL=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const days=x=>x.d.length==7?'Every day':!x.d.length?'No days picked':x.d.join()=='1,2,3,4,5'?'Weekdays':x.d.join()=='0,6'?'Weekends':x.d.map(n=>DL[n].slice(0,3)).join(', ');
function sports(){const mine=ACT.sp.map(x=>`<div class="ms"><div class="mh">${icon(x.id,26)}<b>${esc(spec(x.id).n)}</b>${btn('act rm '+encodeURIComponent(x.id),'Remove','rmv',`data-k="r${esc(x.id)}" aria-label="Remove ${esc(spec(x.id).n)}"`)}</div>
   <div class="dy" role="group" aria-label="Days you play ${esc(spec(x.id).n.toLowerCase())}">${DN.map((n,q)=>btn(`act dow ${q} ${encodeURIComponent(x.id)}`,n,'',`data-k="${q}${esc(x.id)}" aria-pressed="${x.d.includes(q)}" aria-label="${DL[q]}"`)).join('')}</div>
   <div class="opts" role="group" aria-label="Time of day">${Object.entries(TIMES).map(([k,[n]])=>btn(`act tod ${k} ${encodeURIComponent(x.id)}`,n,'',`data-k="${k}${esc(x.id)}" aria-pressed="${x.t==k}"`)).join('')}</div></div>`).join('');
 sheet('Your sports',`<p class="lead2">Only these show on the Activities tab, on the days you play.</p>${mine||'<p class="pe0">Nothing picked yet. Tap a sport below.</p>'}
  <h3>Add a sport</h3>${GROUPS.map(([g,ks])=>{const r=ks.filter(k=>!ACT.sp.some(x=>x.id==k));return r.length?`<h4>${g}</h4><div class="chips">${r.map(k=>btn('act pick '+k,ic(k,22)+S[k].n,'chip',`data-k="p${k}"`)).join('')}</div>`:''}).join('')}
  <h4>Something else</h4><form class="own" data-form="own"><label class="sr" for="ownN">Name of the activity</label><input id="ownN" maxlength="30" placeholder="For example, archery" autocomplete="off"><button class="bt2">Add</button></form>`,'sports')}
function change(f){f();save('act');sports();render();if(G.actSet)G.actSet()}

function sport(id){const X=here(),i=ix(X,sel),x=ACT.sp.find(y=>y.id==id)||{id,t:'any',d:[]},sp=spec(id),r=best(id,X,sel,x.t),[,a,b]=TIMES[x.t],rows=[];
 for(let q=a;q<b;q++){const y=rate(id,X,i+q,x.t=='eve');if(y&&!(sel==today()&&q<Math.floor(nowH())))rows.push([q,y])}
 // hours with the same rating and reason become one line
 const G2=[];rows.forEach(([q,y])=>{const w=y[1].map(HEAT.brief).slice(0,2).join(', ')||'Nothing in the way',m=G2[G2.length-1];if(m&&m.s==y[0]&&m.w==w)m.b=q+1;else G2.push({a:q,b:q+1,s:y[0],w})});
 // a drone's hours end and start with the daylight, to the minute
 if(sp.fly&&!DWIN.night())G2.map(m=>[DWIN.part(X.w,i+m.a),DWIN.part(X.w,i+m.b-1)]).forEach(([p,e],j)=>{const m=G2[j];if(!p||!e)return;if(p[0]){m.a+=p[0]/60;if(j)G2[j-1].b=m.a}if(e[1]<60){m.b-=1-e[1]/60;if(G2[j+1])G2[j+1].a=m.b}});
 const lim=sp.fly?`Uses the limits for ${esc(droneName())} from Settings, the 3 mile visibility rule, storm warnings and TFRs. ${DWIN.night()?'After dark you need night training and a flashing light.':'Hours after sunset are left out, unless you choose Fly after sunset in Settings, Drone.'} The Drone tab also checks the airspace, and a new TFR can appear at any time.`:`Good when it feels like ${deg(sp.t[1])} to ${deg(sp.t[2])}, with wind under ${spdU(sp.w[0])} and gusts under ${spdU(sp.g[0])}${sp.lo?', and at least '+spdU(sp.lo)+' of wind':''}.${sp.wet?' Allows time for the ground to dry.':''}${sp.sn==2?' Counts natural snow only, so check your resort: most make their own.':''}${id=='swim'?' Water temperature isn\'t included.':''}`,more=sp.spray?FIELD.text(X):HEAT.panel(id,X,rows.map(r=>i+r[0]));
 sheet(sp.n,`<p class="sv1">${r&&!r.over&&r.s<3?mark(r.s,WORD[r.s]):''}<b>${dname(sel)}: ${esc(tell(r,x.t))}</b></p><div class="list hrl">${G2.map(m=>`<div class="gr">${mark(m.s,WORD[m.s])}<b>${span(m.a,m.b)}</b><span>${esc(m.w)}</span></div>`).join('')||'<p class="pe0">No hours left in the time you picked.</p>'}</div>${more}
  ${sp.spray?'':`<p class="lead2">${lim} These are common-sense limits, not league rules.</p>`}<div class="pa">${r&&r.s<2?btn(`act planit ${encodeURIComponent(id)}`,ic('plus',18)+'Plan it for '+span(r.a,Math.min(r.b,r.a+2)),'bt2'):''}${btn('act sports','Edit sports','lk2')}</div>`,'sp:'+id)}

function editPlan(p,isNew){const ps=[loc,...fcPlaces().filter(l=>fkey(l)!=fkey(loc))],atk=p.at?fkey(p.at):fkey(loc);if(p.at&&!ps.some(l=>fkey(l)==atk))ps.push(p.at);const mine=ACT.sp.map(x=>x.id),rest=Object.keys(S).filter(k=>k!='out'&&!mine.includes(k)),o=(k)=>`<option value="${esc(k)}" ${p.k==k?'selected':''}>${esc(spec(k).n)}</option>`;
 sheet(isNew?'Add a plan':'Edit plan',`<form class="pf" data-form="plan" data-id="${esc(isNew?'':p.id)}"><label>What<input name="t" required maxlength="80" value="${esc(p.t)}" placeholder="For example, soccer game" autocomplete="off"></label>
  <label>Date<input type="date" name="d" required value="${esc(p.d)}"></label><div class="two2"><label>Starts<input type="time" name="a" value="${esc(p.a)}"></label><label>Ends<input type="time" name="b" value="${esc(p.b)}"></label></div><p class="lead2">Leave the times empty for all day.</p>
  <label>Where<select name="at">${G.SPOTS.options(ps,atk)}</select></label>${G.SPOTS.finder}
  <label>Rate the weather for<select name="k"><option value="">Match it to the name</option>${mine.length?`<optgroup label="Your sports">${mine.map(o).join('')}</optgroup>`:''}<optgroup label="All sports">${rest.map(o).join('')}</optgroup></select></label>
  <label class="ck"><input type="checkbox" name="rep" ${p.rep?'checked':''}>Repeat every week</label>
  <div class="pa">${`<button class="btn">${isNew?'Add plan':'Save'}</button>`}${isNew?'':btn('act del '+encodeURIComponent(p.id),'Delete','lk2')}</div></form>`,'','Cancel');planPlaces=ps}
let planPlaces=[];
function item(src,d,id){if(src=='plan'){const p=PLANS.find(x=>x.id==id);if(p)editPlan(p);return}
 const it=items(d).find(x=>x.src=='cal'&&x.id==id);if(!it)return;const w=wxFor(it,d);
 sheet(it.t,`<p class="lead2">${dname(d,1)}, ${it.all?'all day':at2(d,it.m0)+' to '+at2(d,it.m1)}${it.loc?'. '+esc(it.loc):''}. From ${esc(it.cal)}.</p>${w.wait||w.bad?`<p class="cm">${w.wait?'Loading its forecast…':'Its forecast did not load. Check your connection and try again.'}</p>`:''}${w.lo==null?'':`<div class="list">${it.adr?kv('Forecast for',esc(fcFor(it)),it.off?'you picked the place open in the app':it.miss?'the place open in the app, because this location was not found':''):''}${kv('Weather',WC(w.c,w.day)[1])}${kv('Temperature',deg(w.hi),'low '+deg(w.lo)+', feels '+deg(w.fe))}${kv('Rain chance',w.p==null?'Unknown':w.p+'%')}${kv('Gusts',w.g==null?'Unknown':spdU(w.g))}${w.why?kv('Rated for '+(w.id=='out'?'being outside':esc(spec(w.id).n.toLowerCase())),mark(w.s)+WORD[w.s],esc(w.why)):''}</div>`}
  <div class="pa">${it.at||it.off?btn('act plc '+encodeURIComponent(it.loc),it.off?'Use its own location':'Wrong place? Use '+esc(first(loc.name)),'lk2'):''}${btn('act hide '+encodeURIComponent(it.t),'Hide events with this name','lk2')}</div>`)}
const IOS=()=>!!(G.webkit&&G.webkit.messageHandlers&&G.webkit.messageHandlers.cal);
// what a linked calendar says under its name
const when2=at=>{const t=new Date(at),n=new Date();return t.toDateString()==n.toDateString()?t.toLocaleTimeString([], {hour:'numeric',minute:'2-digit',...(SET.clock=='24'?{hourCycle:'h23'}:{hour12:true})}).toLowerCase():t.toLocaleDateString([], {month:'short',day:'numeric'})};
const about=c=>c.src=='ios'?'updates by itself':c.src=='google'?(c.out?'sign in again to update':G.GCAL.app?'updates by itself':'updated '+when2(c.at)):'added '+when2(c.at);
function calRow(c){const n=c.ev.length,g=c.src=='google';
 return `<div class="cr"><span><b>${esc(c.name)}</b>${g&&c.who?`<small class="who">${esc(c.who)}</small>`:''}<small>${n} event${n==1?'':'s'}, ${about(c)}</small>${g&&c.cals.length?`<small>With ${esc(c.cals.join(', '))}</small>`:''}</span><span class="crb">${g&&G.GCAL.on()&&(c.out||!G.GCAL.app)?btn('act goog',c.out?'Sign in':'Update','rmv'):''}${btn('act calrm '+encodeURIComponent(c.id),'Remove','rmv',`aria-label="Remove ${esc(c.name)}"`)}</span></div>`}
function calendar(msg,more=''){const g=G.GCAL.on()&&!CAL.list.some(c=>c.src=='google');sheet('Calendar',`<p class="lead2">Events get the weather for their own time and place. They stay on this device. Only the town of a location is sent, to look up its forecast.</p>${msg?`<p class="cm" role="status">${esc(msg)}${more}</p>`:''}
  ${CAL.list.map(calRow).join('')}
  <div class="pa col">${g?btn('act goog',ic('cal',18)+'Google Calendar','bt2 w'):''}${IOS()&&!CAL.list.some(c=>c.src=='ios')?btn('act calios',ic('cal',18)+"Use this device's calendar",'bt2 w'):''}<label class="bt2 w flb">${ic('plus',18)}Add a calendar file<input type="file" id="calF" accept=".ics,.ical,.zip,text/calendar"></label></div>
  ${g?`<p class="lead2">Google Calendar opens Google's own page to sign in. Tick both boxes there. Weather DX can see your events and never change them. Google may first warn that it hasn't verified this app, because Weather DX hasn't been through its review.</p>`:''}
  ${CAL.hide.length?`<p class="lead2">${CAL.hide.length} event name${CAL.hide.length==1?'':'s'} hidden. ${btn('act unhide','Show them again','lk2')}</p>`:''}
  <h3>Where to get a file</h3>${G.GCAL.on()?'':`<details><summary>Google Calendar</summary><p>On a computer, open Google Calendar, then Settings, then Import and export, then Export. Add the .zip file it saves here.</p></details>`}<details><summary>Apple Calendar on a Mac</summary><p>Pick the calendar, then File, then Export, then Export. Add the .ics file here.</p></details><details><summary>Outlook</summary><p>On the web, open Settings, then Calendar, then Shared calendars, then publish a calendar and open its ICS link to save the file. Add it here.</p></details><details><summary>A team or school schedule</summary><p>Look for "Add to calendar" or "iCal" on its page. Download the .ics file and add it here.</p></details><p class="lead2">A file is a copy, so add it again when your calendar changes.</p>`,'cal')}
async function addFile(f){if(!f)return;let m;try{const n=Date.now(),r=await ICS.read(f,n-864e5,n+366*864e5);if(!r.events.length)m='That file has no events in the next 12 months.';else{const nm=r.name;CAL.list=CAL.list.filter(c=>!(c.src=='file'&&c.name==nm));CAL.list.push({id:'c'+n.toString(36),name:nm,src:'file',at:n,ev:r.events});const lk=CAL.list.filter(c=>c.src!='file');CAL.list=[...lk,...CAL.list.filter(c=>c.src=='file').slice(lk.length-8)];if(save('cal')===null){CAL.list.pop();m='This device has no room left to keep that calendar.'}else m=`Added ${r.events.length} events from ${nm}.`}}
 catch(e){m=e.message=='big'?'That file is too large. Export one calendar at a time.':'That is not a calendar file. Look for one that ends in .ics or .zip.'}
 calendar(m);render()}
// the iPhone app reads the phone's own calendar, after iOS asks the person
async function ios(first){if(!IOS())return;let r;try{r=await G.webkit.messageHandlers.cal.postMessage({days:180})}catch(e){r=null}
 if(!r||!r.ok){if(first)calendar(r&&r.why=='denied'?'Calendar access is off. Turn it on for Weather DX in the iPhone Settings app, under Privacy, then Calendars.':'The calendar could not be read. Try again.');return}
 const ev=(Array.isArray(r.events)?r.events:[]).slice(0,400);CAL.list=CAL.list.filter(c=>c.src!='ios');CAL.list.unshift({id:'ios',name:'This device',src:'ios',at:Date.now(),ev});save('cal');readAll();if(first)calendar(`Linked. ${ev.length} events in the next 6 months.`);render()}
// Google Calendar (google.js): read after signing in, then again when the app opens or comes back on screen for as long as Google allows without asking
const GC=()=>CAL.list.find(c=>c.src=='google');
const GSAY={no:'Google Calendar was not linked, because the sign-in was closed or turned down.',box:'Google did not share your events. Try again, and tick both boxes on Google\'s page.',stray:'That Google sign-in did not start here, or it took too long. Try again.',signin:'Google needs you to sign in again.',net:'Google could not be reached. Check your connection and try again.',busy:'Google Calendar is busy. Try again in a few minutes.',off:'Google Calendar is not switched on for Weather DX yet.',room:'This device has no room left to keep that calendar.'};
const gsay=w=>GSAY[w]||'Google Calendar could not be read. Try again.';
let gRun=0,gBusy=0; // a new number stops a read that is still going, so an unlinked calendar can't come back
async function gsync(first){if(gBusy&&!first)return;const n=++gRun;gBusy=1;let m;
 try{const r=await G.GCAL.read();if(n!=gRun)return;
  const was=CAL.list;CAL.list=[{id:'google',name:'Google Calendar',src:'google',at:Date.now(),who:r.who,cals:r.cals,only:r.only,ev:r.ev},...was.filter(c=>c.src!='google')];
  if(save('cal')===null){CAL.list=was;m=gsay('room')}else{readAll();m=`Linked. ${r.ev.length} event${r.ev.length==1?'':'s'} in the next 6 months.${r.only?' Only your main calendar is included. To add the others, remove the link, link it again and tick both boxes.':''}`}}
 catch(e){if(n!=gRun)return;m=gsay(e.why);const c=GC();if(c&&/^(signin|box)$/.test(e.why)){c.out=true;save('cal')}}
 finally{if(n==gRun)gBusy=0}
 if(first)calendar(m);render()}
async function gin(){const c=GC();try{if(!(c&&G.GCAL.live()&&!c.out)){calendar('Opening Google…');await G.GCAL.signIn(c?c.who:'',!!c)}calendar('Reading your Google Calendar…');await gsync(1)}catch(e){calendar(gsay(e.why))}}
// unlinking removes the events first, then asks Google to end the access
async function gout(){gRun++;gBusy=0;const gone='Google Calendar is unlinked and its events are off this device.';calendar(gone);render();const ok=await G.GCAL.out();
 if($('sht').open&&$('sht').dataset.k=='cal')calendar(gone+(ok?' Weather DX no longer has access to it.':' Google may still list Weather DX. You can take it off in '),ok?'':'<a href="https://myaccount.google.com/permissions" target="_blank" rel="noopener noreferrer">your Google account</a>.')}
function allergy(){sheet('Allergies',`<p class="lead2">Pick what bothers you. Only those rows show, and you can change this any time.</p><div class="chips">${Object.entries(ALS).map(([k,n])=>btn('act al '+k,n,'chip',`data-k="a${k}" aria-pressed="${ACT.al.includes(k)}"`)).join('')}</div>`)}

const DOA={
 day:t=>{if(!has(here(),t)&&!W.daily.time.includes(t))return;auto=0;sel=t;cur=null;render()},
 sport:id=>sport(id),sports:()=>sports(),pick:k=>change(()=>ACT.sp.push({id:k,d:[0,1,2,3,4,5,6],t:'any'})),
 rm:id=>change(()=>ACT.sp=ACT.sp.filter(x=>x.id!=id)),
 dow:(q,id)=>change(()=>{const x=ACT.sp.find(y=>y.id==id),n=+q;if(x)x.d=x.d.includes(n)?x.d.filter(z=>z!=n):[...x.d,n].sort()}),
 tod:(k,id)=>change(()=>{const x=ACT.sp.find(y=>y.id==id);if(x&&TIMES[k])x.t=k}),
 add:()=>editPlan({t:'',d:sel,a:'',b:'',k:'',rep:'',at:null},1),
 planit:id=>{const r=best(id,here(),sel,(ACT.sp.find(x=>x.id==id)||{}).t);editPlan({t:spec(id).n,d:sel,a:hm(r.a),b:hm(Math.min(r.b,r.a+2)),k:id,rep:'',at:null},1)},
 item:(s,d,id)=>item(s,d,id),del:id=>{const p=PLANS.find(p=>p.id==id);PLANS=PLANS.filter(p=>p.id!=id);save('plans');if(p)left(p.at);$('sht').close();render()},
 more:()=>{allPlans=!allPlans;render()},cal:()=>calendar(),calrm:id=>{const g=GC();CAL.list=CAL.list.filter(c=>c.id!=id);if(!CAL.list.length){CAL.off=[];G.PLC.forget();try{localStorage.removeItem('pfc')}catch(e){}}save('cal');if(g&&g.id==id)return gout();calendar();render()},calios:()=>ios(1),goog:()=>gin(),
 plc:l=>{CAL.off=CAL.off.includes(l)?CAL.off.filter(x=>x!=l):[...CAL.off,l].slice(-60);save('cal');$('sht').close();render()},
 hide:t=>{CAL.hide.push(t);save('cal');$('sht').close();render()},unhide:()=>{CAL.hide=[];save('cal');calendar();render()},
 heat:id=>{if(ACT.heat)delete ACT.heat;else ACT.heat=1;save('act');HEAT.set(ACT.heat);render();if(id)sport(id)},
 allergy:()=>allergy(),al:k=>{ACT.al=ACT.al.includes(k)?ACT.al.filter(x=>x!=k):[...ACT.al,k];save('act');allergy();render();if(G.actSet)G.actSet()}};
DO.act=(k,...a)=>{if(!ACT)readAll();if(Object.hasOwn(DOA,k))DOA[k](...a.map(x=>{try{return decodeURIComponent(x)}catch(e){return x}}))};
FORM.own=f=>{const n=$('ownN').value.replace(/\s+/g,' ').trim().slice(0,30);if(!n)return;const g=guess(n),k=g&&S[g].n.toLowerCase()==n.toLowerCase()?g:'own:'+n;change(()=>{if(!ACT.sp.some(x=>x.id==k))ACT.sp.push({id:k,d:[0,1,2,3,4,5,6],t:'any'})})};
FORM.plan=f=>{const v=n=>f.elements[n].value,t=v('t').trim();if(!t||!/^\d{4}-\d\d-\d\d$/.test(v('d')))return;const l=planPlaces[+v('at')],id=f.dataset.id||'p'+Date.now().toString(36);
 const p={id,t:t.slice(0,80),d:v('d'),a:v('a'),b:v('a')?v('b'):'',k:v('k'),rep:f.elements.rep.checked?'week':'',at:l?{lat:l.lat,lon:l.lon,name:l.name}:null};
 const was=PLANS.find(x=>x.id==id);PLANS=PLANS.filter(x=>x.id!=id);PLANS.push(p);save('plans');if(was)left(was.at);$('sht').close();if(W.daily.time.includes(p.d)&&p.d>=today()){auto=0;sel=p.d;cur=null}render()};
document.addEventListener('change',e=>{if(e.target.id=='calF')addFile(e.target.files[0])});
function start(){readAll();PLANS.filter(p=>p.at&&!ahead(p)).forEach(p=>left(p.at));if(CAL.list.some(c=>c.src=='ios'))ios();
 const r=G.GCAL.back();
 if(r&&r.ok){if(!r.quiet||!GC())calendar('Reading your Google Calendar…');gsync(!r.quiet||!GC())}else if(r)calendar(gsay(r.why));else if(GC()&&!GC().out&&G.GCAL.on()&&G.GCAL.live())gsync();
 // the app can stay open for days, so a linked calendar is read again when it comes back on screen
 document.addEventListener('visibilitychange',()=>{if(document.hidden)return;const old=k=>CAL.list.some(x=>x.src==k&&!x.out&&Date.now()-x.at>6e5);if(old('ios'))ios();if(old('google')&&G.GCAL.on()&&G.GCAL.live())gsync()})}
G.ACT={render,uses,leave,flies,roads,has:k=>has1(k),again:()=>{render();const k=$('sht').dataset.k||'';if($('sht').open&&k.startsWith('sp:'))sport(k.slice(3))},daily,wxFor,start,rate,best,guess,items,pollen,seasons,readAll,summary:()=>{if(!ACT)readAll();return {sports:ACT.sp.map(x=>spec(x.id).n),al:ACT.al.map(k=>ALS[k]),cal:CAL.list.length}},S,P,GROUPS,ic};
})(typeof window!='undefined'?window:globalThis);
