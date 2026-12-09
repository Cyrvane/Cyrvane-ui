import { Component, computed, input } from '@angular/core';
import { thumbKind } from './component-thumb';

/**
 * Schematic thumbnail of a component: a light "future white" stage with a simple drawing of its shape.
 * Decorative: the card that holds it carries the name.
 */
@Component({
  selector: 'app-component-thumb',
  host: { class: 'thumb', 'aria-hidden': 'true' },
  template: `
    <svg viewBox="0 0 240 150" fill="none" xmlns="http://www.w3.org/2000/svg">
      @switch (kind()) {
        @case ('input') {
          <rect class="o" x="50" y="58" width="140" height="34" rx="1.5" />
          <path class="l" d="M64 75h60" />
          <path class="s" d="M66 66v18" />
        }
        @case ('select') {
          <rect class="o" x="50" y="30" width="140" height="28" rx="1.5" />
          <path class="l" d="M62 44h50" />
          <path class="s" d="m170 41 5 5 5-5" />
          <rect class="o" x="50" y="64" width="140" height="62" rx="1.5" />
          <rect class="a" x="56" y="70" width="128" height="16" rx="1.5" />
          <path class="l" d="M64 78h56M64 98h70M64 114h44" />
        }
        @case ('checkbox') {
          <rect class="k" x="70" y="50" width="20" height="20" rx="1.5" />
          <path class="w" d="m75 60 4 4 7-8" />
          <path class="l" d="M102 60h66" />
          <rect class="o" x="70" y="82" width="20" height="20" rx="1.5" />
          <path class="l" d="M102 92h48" />
        }
        @case ('radio') {
          <circle class="o" cx="80" cy="60" r="10" />
          <circle class="k" cx="80" cy="60" r="5" />
          <path class="l" d="M100 60h64" />
          <circle class="o" cx="80" cy="92" r="10" />
          <path class="l" d="M100 92h44" />
        }
        @case ('toggle') {
          <rect class="k" x="70" y="60" width="52" height="30" rx="15" />
          <circle class="wf" cx="107" cy="75" r="11" />
          <path class="l" d="M136 75h36" />
        }
        @case ('slider') {
          <path class="track" d="M50 75h140" />
          <path class="trackk" d="M50 75h82" />
          <circle class="o" cx="132" cy="75" r="10" />
        }
        @case ('textarea') {
          <rect class="o" x="45" y="32" width="150" height="86" rx="1.5" />
          <path class="l" d="M58 50h110M58 66h96M58 82h104M58 98h60" />
        }
        @case ('tags') {
          <rect class="o" x="40" y="58" width="160" height="34" rx="1.5" />
          <rect class="a" x="48" y="65" width="44" height="20" rx="10" />
          <rect class="a" x="98" y="65" width="54" height="20" rx="10" />
          <path class="s" d="M162 68v14" />
        }
        @case ('otp') {
          @for (x of [52, 86, 120, 154]; track x) {
            <rect class="o" [attr.x]="x" y="56" width="28" height="38" rx="1.5" />
          }
          <circle class="k" cx="66" cy="75" r="4" />
          <circle class="k" cx="100" cy="75" r="4" />
        }
        @case ('rating') {
          @for (x of [60, 90, 120, 150, 180]; track x) {
            <path
              [class]="x < 150 ? 'k' : 'o'"
              [attr.d]="'M' + x + ' 62l4.5 9 10 1.5-7.2 7 1.7 10-9-4.7-9 4.7 1.7-10-7.2-7 10-1.5z'"
            />
          }
        }
        @case ('knob') {
          <circle class="track" cx="120" cy="75" r="40" />
          <path class="trackk" d="M92 103a40 40 0 1 1 64-12" />
          <path class="l" d="M108 76h24" />
        }
        @case ('color') {
          <rect class="spectrum" x="50" y="28" width="140" height="74" rx="1.5" />
          <circle class="o" cx="146" cy="50" r="7" />
          <rect class="hue" x="50" y="110" width="140" height="10" rx="5" />
        }
        @case ('upload') {
          <rect class="dash" x="50" y="32" width="140" height="86" rx="1.5" />
          <path class="s" d="M120 92V60m-12 12 12-12 12 12" />
        }
        @case ('calendar') {
          <rect class="o" x="62" y="26" width="116" height="100" rx="1.5" />
          <path class="l" d="M76 42h40" />
          @for (row of [0, 1, 2, 3]; track row) {
            @for (col of [0, 1, 2, 3, 4, 5]; track col) {
              <rect
                [class]="row === 1 && col === 3 ? 'k' : 'a'"
                [attr.x]="74 + col * 16"
                [attr.y]="56 + row * 16"
                width="11"
                height="11"
                rx="1.5"
              />
            }
          }
        }
        @case ('signature') {
          <rect class="o" x="45" y="35" width="150" height="80" rx="1.5" />
          <path class="s" d="M62 92c12-30 20-30 22-8s10 10 18-6 14-10 16 4 12 0 22-10" />
          <path class="line" d="M60 104h120" />
        }
        @case ('button') {
          <rect class="k" x="78" y="58" width="84" height="34" rx="1.5" />
          <path class="wl" d="M98 75h44" />
        }
        @case ('buttons') {
          <rect class="k" x="52" y="58" width="66" height="34" rx="1.5" />
          <path class="wl" d="M68 75h34" />
          <rect class="o" x="122" y="58" width="66" height="34" rx="1.5" />
          <path class="l" d="M138 75h34" />
        }
        @case ('fab') {
          <circle class="k" cx="160" cy="104" r="18" />
          <path class="w" d="M160 96v16m-8-8h16" />
          <circle class="o" cx="160" cy="62" r="11" />
          <circle class="o" cx="118" cy="104" r="11" />
          <circle class="o" cx="128" cy="72" r="11" />
        }
        @case ('menu') {
          <rect class="o" x="70" y="24" width="100" height="102" rx="1.5" />
          <rect class="a" x="76" y="46" width="88" height="18" rx="1.5" />
          <path class="l" d="M84 36h50M84 55h56M84 76h46M84 96h60M84 114h40" />
        }
        @case ('menubar') {
          <rect class="o" x="30" y="44" width="180" height="30" rx="1.5" />
          <path class="l" d="M44 59h24M80 59h24M116 59h24" />
          <rect class="o" x="74" y="80" width="82" height="48" rx="1.5" />
          <path class="l" d="M84 94h50M84 112h40" />
        }
        @case ('tabs') {
          <path class="line" d="M36 62h168" />
          <path class="tab" d="M40 62h50" />
          <path class="l" d="M50 50h30M104 50h30M158 50h30" />
          <rect class="o" x="36" y="72" width="168" height="50" rx="1.5" />
          <path class="l" d="M50 90h80M50 106h56" />
        }
        @case ('breadcrumb') {
          <path class="l" d="M46 75h30M104 75h30" />
          <path class="s" d="m86 69 6 6-6 6m58-12 6 6-6 6" />
          <path class="lk" d="M160 75h34" />
        }
        @case ('stepper') {
          <path class="line" d="M60 75h120" />
          <circle class="k" cx="60" cy="75" r="12" />
          <circle class="k" cx="120" cy="75" r="12" />
          <circle class="o" cx="180" cy="75" r="12" />
        }
        @case ('paginator') {
          @for (x of [52, 82, 112, 142, 172]; track x) {
            <rect [class]="x === 112 ? 'k' : 'o'" [attr.x]="x - 12" y="62" width="24" height="26" rx="1.5" />
          }
        }
        @case ('sidebar') {
          <rect class="o" x="30" y="24" width="180" height="102" rx="1.5" />
          <rect class="a" x="30" y="24" width="58" height="102" rx="1.5" />
          <path class="l" d="M42 44h32M42 62h26M42 80h30M42 98h22" />
          <path class="l" d="M104 44h70M104 62h86" />
        }
        @case ('accordion') {
          @for (y of [30, 62, 104]; track y) {
            <rect class="o" x="46" [attr.y]="y" width="148" [attr.height]="y === 62 ? 36 : 22" rx="1.5" />
            <path class="l" [attr.d]="'M58 ' + (y + 11) + 'h56'" />
          }
          <path class="l" d="M58 86h90" />
        }
        @case ('card') {
          <rect class="o" x="64" y="20" width="112" height="110" rx="1.5" />
          <rect class="a" x="72" y="28" width="96" height="46" rx="1.5" />
          <path class="lk" d="M74 90h60" />
          <path class="l" d="M74 104h84M74 116h50" />
        }
        @case ('split') {
          <rect class="o" x="36" y="30" width="78" height="90" rx="1.5" />
          <rect class="o" x="126" y="30" width="78" height="90" rx="1.5" />
          <path class="l" d="M48 48h40M48 64h50M138 48h44M138 64h30" />
          <path class="s" d="M120 66v18" />
        }
        @case ('divider') {
          <path class="l" d="M50 48h110M50 62h80" />
          <path class="line" d="M40 78h160" />
          <path class="l" d="M50 94h120M50 108h70" />
        }
        @case ('dialog') {
          <rect class="scrim" x="0" y="0" width="240" height="150" />
          <rect class="o" x="40" y="20" width="160" height="110" rx="1.5" />
          <path class="lk" d="M54 38h60" />
          <path class="s" d="m178 33 8 8M186 33l-8 8" />
          <path class="line" d="M40 52h160M40 104h160" />
          <path class="l" d="M54 68h120M54 84h96" />
          <rect class="k" x="146" y="110" width="42" height="14" rx="1.5" />
        }
        @case ('drawer') {
          <rect class="scrim" x="0" y="0" width="240" height="150" />
          <rect class="o" x="136" y="0" width="104" height="150" />
          <path class="lk" d="M150 26h50" />
          <path class="l" d="M150 46h70M150 62h56M150 78h64" />
        }
        @case ('popover') {
          <rect class="k" x="100" y="100" width="40" height="22" rx="1.5" />
          <path class="o" d="M60 30h120a5 5 0 0 1 5 5v44a5 5 0 0 1-5 5h-52l-8 8-8-8H60a5 5 0 0 1-5-5V35a5 5 0 0 1 5-5z" />
          <path class="l" d="M72 48h80M72 64h56" />
        }
        @case ('command') {
          <rect class="o" x="44" y="22" width="152" height="108" rx="1.5" />
          <path class="line" d="M44 48h152" />
          <path class="s" d="M58 35h0" />
          <path class="l" d="M66 35h60" />
          <rect class="a" x="52" y="56" width="136" height="18" rx="1.5" />
          <path class="l" d="M62 65h70M62 86h60M62 104h80" />
        }
        @case ('table') {
          <rect class="o" x="30" y="26" width="180" height="98" rx="1.5" />
          <rect class="a" x="30" y="26" width="180" height="20" rx="1.5" />
          @for (y of [64, 84, 104]; track y) {
            <path class="line" [attr.d]="'M30 ' + (y - 10) + 'h180'" />
            <path class="l" [attr.d]="'M42 ' + y + 'h40M100 ' + y + 'h50M166 ' + y + 'h30'" />
          }
        }
        @case ('list') {
          @for (y of [36, 62, 88, 114]; track y) {
            <rect [class]="y === 62 ? 'a' : 'o'" x="54" [attr.y]="y - 10" width="132" height="20" rx="1.5" />
            <path class="l" [attr.d]="'M66 ' + y + 'h' + (y === 88 ? 50 : 76)" />
          }
        }
        @case ('tree') {
          <path class="line" d="M62 40v74M62 64h22M62 88h22M96 88v26h22" />
          <path class="lk" d="M56 40h50" />
          <path class="l" d="M92 64h56M92 88h46M126 114h40" />
        }
        @case ('org') {
          <rect class="k" x="100" y="24" width="40" height="24" rx="1.5" />
          <path class="line" d="M120 48v14M66 62h108M66 62v14M120 62v14M174 62v14" />
          <rect class="o" x="46" y="76" width="40" height="24" rx="1.5" />
          <rect class="o" x="100" y="76" width="40" height="24" rx="1.5" />
          <rect class="o" x="154" y="76" width="40" height="24" rx="1.5" />
        }
        @case ('timeline') {
          <path class="line" d="M70 26v100" />
          @for (y of [40, 75, 110]; track y) {
            <circle [class]="y === 40 ? 'k' : 'o'" cx="70" [attr.cy]="y" r="7" />
            <path class="l" [attr.d]="'M88 ' + y + 'h' + (y === 75 ? 60 : 84)" />
          }
        }
        @case ('diagram') {
          <rect class="o" x="30" y="30" width="56" height="30" rx="1.5" />
          <rect class="k" x="154" y="56" width="56" height="30" rx="1.5" />
          <rect class="o" x="30" y="92" width="56" height="30" rx="1.5" />
          <path class="s" d="M86 45c34 0 34 26 68 26M86 107c34 0 34-36 68-36" />
        }
        @case ('stat') {
          <rect class="o" x="54" y="30" width="132" height="90" rx="1.5" />
          <path class="l" d="M68 48h40" />
          <path class="big" d="M68 76h60" />
          <path class="s" d="M68 104l20-8 16 4 22-14 16 6" />
        }
        @case ('line') {
          <path class="line" d="M36 120h168M36 30v90" />
          <path class="area" d="M36 108l30-24 28 12 30-34 30 14 30-38 20 6v76H36z" />
          <path class="s" d="M36 108l30-24 28 12 30-34 30 14 30-38 20 6" />
        }
        @case ('bar') {
          <path class="line" d="M36 120h168" />
          @for (bar of [[50, 60], [80, 34], [110, 72], [140, 48], [170, 84]]; track bar[0]) {
            <rect [class]="bar[1] === 84 ? 'k' : 'a2'" [attr.x]="bar[0]" [attr.y]="120 - bar[1]" width="20" [attr.height]="bar[1]" rx="1.5" />
          }
        }
        @case ('pie') {
          <circle class="a2" cx="120" cy="75" r="48" />
          <path class="k" d="M120 75V27a48 48 0 0 1 45.6 62.8z" />
          <circle class="hole" cx="120" cy="75" r="22" />
        }
        @case ('radar') {
          <path class="o" d="m120 24 48 35-18 56h-60l-18-56z" />
          <path class="o" d="m120 48 26 19-10 30h-32l-10-30z" />
          <path class="areak" d="m120 34 36 30-20 40-34-6-12-34z" />
        }
        @case ('gauge') {
          <path class="track" d="M64 110a56 56 0 0 1 112 0" />
          <path class="trackk" d="M64 110a56 56 0 0 1 86-47" />
          <path class="s" d="M120 110l22-30" />
          <circle class="k" cx="120" cy="110" r="5" />
        }
        @case ('grid') {
          @for (row of [0, 1, 2, 3]; track row) {
            @for (col of [0, 1, 2, 3, 4, 5]; track col) {
              <rect
                [attr.class]="'heat h' + ((row * 3 + col * 2) % 4)"
                [attr.x]="48 + col * 24"
                [attr.y]="28 + row * 24"
                width="21"
                height="21"
                rx="1.5"
              />
            }
          }
        }
        @case ('surface') {
          <path class="o" d="m120 30 70 30-70 30-70-30z" />
          <path class="o" d="M50 60v40l70 30 70-30V60" />
          <path class="line" d="m120 90v40" />
          <path class="s" d="M60 70c20-12 30 14 50 4s30-20 50-4 20 8 22 6" />
        }
        @case ('avatar') {
          <circle class="a2" cx="90" cy="75" r="26" />
          <circle class="o" cx="90" cy="66" r="9" />
          <path class="o" d="M74 92a16 14 0 0 1 32 0" />
          <circle class="k" cx="148" cy="75" r="20" />
          <circle class="a2" cx="176" cy="75" r="20" />
        }
        @case ('chip') {
          <rect class="o" x="44" y="60" width="74" height="30" rx="15" />
          <path class="l" d="M60 75h40" />
          <rect class="k" x="126" y="60" width="74" height="30" rx="15" />
          <path class="wl" d="M142 75h28" />
        }
        @case ('code') {
          <rect class="o" x="36" y="28" width="168" height="94" rx="1.5" />
          <path class="lk" d="M52 48h30" />
          <path class="l" d="M88 48h50M60 66h70M60 84h90M52 102h24" />
        }
        @case ('terminal') {
          <rect class="k" x="36" y="28" width="168" height="94" rx="1.5" />
          <path class="wl" d="M52 52l8 6-8 6M70 64h40" />
          <path class="wl" d="M52 88h70" />
        }
        @case ('number') {
          <path class="big" d="M70 64h30M112 64h30M154 64h18" />
          <path class="l" d="M70 92h100" />
        }
        @case ('kbd') {
          <rect class="o" x="72" y="56" width="40" height="38" rx="1.5" />
          <rect class="o" x="128" y="56" width="40" height="38" rx="1.5" />
          <path class="lk" d="M84 75h16M140 75h16" />
        }
        @case ('qr') {
          <rect class="o" x="74" y="29" width="92" height="92" rx="1.5" />
          @for (c of [[82, 37], [138, 37], [82, 93]]; track c[0] + c[1]) {
            <rect class="s" [attr.x]="c[0] + 1" [attr.y]="c[1] + 1" width="18" height="18" rx="1.5" style="stroke-width: 3" />
            <rect class="k" [attr.x]="c[0] + 6" [attr.y]="c[1] + 6" width="8" height="8" rx="1" />
          }
          @for (m of [[108, 37], [116, 45], [108, 53], [124, 37], [108, 69], [116, 77], [132, 69], [148, 69], [156, 77], [140, 85], [82, 69], [90, 77], [98, 69], [124, 93], [116, 101], [132, 109], [148, 93], [156, 101], [140, 109], [124, 61], [148, 109]]; track m[0] * 1000 + m[1]) {
            <rect class="k" [attr.x]="m[0]" [attr.y]="m[1]" width="6" height="6" rx="1" />
          }
        }
        @case ('flag') {
          <rect class="a2" x="80" y="50" width="80" height="18" rx="1.5" />
          <rect class="o" x="80" y="68" width="80" height="18" />
          <rect class="a2" x="80" y="86" width="80" height="18" rx="1.5" />
        }
        @case ('image') {
          <rect class="o" x="44" y="26" width="152" height="98" rx="1.5" />
          <circle class="a2" cx="158" cy="52" r="10" />
          <path class="area" d="M44 112l40-40 30 28 22-18 60 42H44z" />
        }
        @case ('video') {
          <rect class="o" x="44" y="26" width="152" height="98" rx="1.5" />
          <path class="k" d="M110 58v26l22-13z" />
          <path class="s" d="M56 112h128" />
          <path class="a2" d="M56 110.5h52v3H56z" />
        }
        @case ('carousel') {
          <rect class="a" x="22" y="38" width="40" height="72" rx="1.5" />
          <rect class="o" x="70" y="30" width="100" height="88" rx="1.5" />
          <rect class="a" x="178" y="38" width="40" height="72" rx="1.5" />
          <circle class="k" cx="108" cy="132" r="3" />
          <circle class="a2" cx="120" cy="132" r="3" />
          <circle class="a2" cx="132" cy="132" r="3" />
        }
        @case ('compare') {
          <rect class="o" x="44" y="26" width="152" height="98" rx="1.5" />
          <rect class="a2" x="44" y="26" width="76" height="98" rx="1.5" />
          <path class="s" d="M120 26v98" />
          <circle class="k" cx="120" cy="75" r="10" />
        }
        @case ('map') {
          <rect class="o" x="36" y="26" width="168" height="98" rx="1.5" />
          <path class="line" d="M36 70c40-10 60 20 100 6s50-20 68-14M90 26c-6 40 10 60 0 98" />
          <path class="k" d="M150 46a12 12 0 0 1 12 12c0 10-12 22-12 22s-12-12-12-22a12 12 0 0 1 12-12z" />
          <circle class="hole" cx="150" cy="58" r="4" />
        }
        @case ('pdf') {
          <rect class="a" x="52" y="22" width="40" height="52" rx="1.5" />
          <rect class="a" x="52" y="80" width="40" height="52" rx="1.5" />
          <rect class="o" x="104" y="18" width="88" height="114" rx="1.5" />
          <path class="lk" d="M116 36h40" />
          <path class="l" d="M116 54h62M116 68h54M116 82h62M116 96h40" />
        }
        @case ('cube') {
          <path class="a2" d="m120 30 44 22-44 22-44-22z" />
          <path class="o" d="M76 52v46l44 22V74z" />
          <path class="k" d="M164 52v46l-44 22V74z" />
          <path class="line" d="M50 128h140" />
        }
        @case ('alert') {
          <rect class="o" x="36" y="50" width="168" height="50" rx="1.5" />
          <rect class="k" x="36" y="50" width="4" height="50" rx="1.5" />
          <circle class="k" cx="60" cy="68" r="7" />
          <path class="lk" d="M76 68h60" />
          <path class="l" d="M76 84h100" />
        }
        @case ('toast') {
          <rect class="a" x="84" y="24" width="124" height="34" rx="1.5" />
          <rect class="o" x="76" y="66" width="140" height="40" rx="1.5" />
          <circle class="k" cx="96" cy="86" r="7" />
          <path class="l" d="M112 82h70M112 94h50" />
        }
        @case ('progress') {
          <path class="track" d="M50 68h140" />
          <path class="trackk" d="M50 68h92" />
          <path class="l" d="M50 92h40M168 92h22" />
        }
        @case ('spinner') {
          <circle class="track" cx="120" cy="75" r="28" />
          <path class="trackk" d="M120 47a28 28 0 0 1 28 28" />
        }
        @case ('skeleton') {
          <circle class="a2" cx="66" cy="54" r="16" />
          <rect class="a2" x="92" y="44" width="90" height="10" rx="5" />
          <rect class="a2" x="92" y="60" width="60" height="8" rx="4" />
          <rect class="a2" x="50" y="86" width="140" height="10" rx="5" />
          <rect class="a2" x="50" y="104" width="110" height="10" rx="5" />
        }
        @case ('badge') {
          <rect class="o" x="70" y="56" width="60" height="38" rx="1.5" />
          <path class="l" d="M84 75h30" />
          <circle class="k" cx="130" cy="56" r="10" />
          <rect class="a2" x="146" y="64" width="40" height="22" rx="11" />
        }
        @case ('empty') {
          <rect class="dash" x="80" y="26" width="80" height="60" rx="1.5" />
          <path class="lk" d="M90 104h60" />
          <path class="l" d="M98 118h44" />
        }
        @case ('ai-chat') {
          <rect class="k" x="112" y="24" width="96" height="26" rx="13" />
          <path class="wl" d="M126 37h64" />
          <circle class="a2" cx="42" cy="72" r="9" />
          <rect class="o" x="58" y="60" width="110" height="40" rx="1.5" />
          <path class="l" d="M72 74h80M72 88h56" />
          <rect class="k" x="138" y="108" width="70" height="24" rx="12" />
        }
        @case ('chat') {
          <rect class="o" x="50" y="16" width="140" height="118" rx="1.5" />
          <path class="line" d="M50 38h140M50 108h140" />
          <circle class="a2" cx="64" cy="27" r="5" />
          <path class="lk" d="M76 27h40" style="stroke-width: 4" />
          <rect class="a" x="60" y="46" width="72" height="18" rx="9" />
          <path class="l" d="M70 55h50" style="stroke-width: 4" />
          <rect class="k" x="104" y="70" width="76" height="18" rx="9" />
          <path class="wl" d="M114 79h56" />
          <rect class="a" x="60" y="92" width="50" height="12" rx="6" />
          <path class="l" d="M62 121h70" style="stroke-width: 4" />
          <circle class="k" cx="176" cy="121" r="7" />
          <path class="w" d="M173 121h6m-2-3 3 3-3 3" style="stroke-width: 1.5" />
        }
        @case ('prompt') {
          <rect class="o" x="36" y="42" width="168" height="66" rx="1.5" />
          <path class="l" d="M52 62h90" />
          <rect class="a" x="52" y="82" width="38" height="14" rx="7" />
          <circle class="k" cx="186" cy="89" r="10" />
          <path class="w" d="M186 94v-10m-4 4 4-4 4 4" />
        }
        @case ('steps') {
          @for (y of [40, 75, 110]; track y) {
            <rect [class]="y === 40 ? 'k' : 'o'" x="56" [attr.y]="y - 8" width="16" height="16" rx="1.5" />
            <path class="l" [attr.d]="'M84 ' + y + 'h' + (y === 75 ? 74 : 96)" />
          }
          <path class="w" d="m60 40 3 3 6-6" />
        }
        <!-- Drawings of their own, keyed by slug. -->
        @case ('autocomplete') {
          <rect class="o" x="50" y="30" width="140" height="28" rx="1.5" />
          <path class="lk" d="M62 44h28" />
          <path class="s" d="M94 37v14" />
          <rect class="o" x="50" y="64" width="140" height="58" rx="1.5" />
          <rect class="a" x="56" y="70" width="128" height="16" rx="1.5" />
          <path class="lk" d="M64 78h20" />
          <path class="l" d="M88 78h40M64 98h20M88 98h50M64 114h20M88 114h30" />
        }
        @case ('cascade-select') {
          <rect class="o" x="40" y="28" width="160" height="26" rx="1.5" />
          <path class="l" d="M52 41h50" />
          <path class="s" d="m180 38 5 5 5-5" />
          <rect class="o" x="40" y="60" width="78" height="64" rx="1.5" />
          <rect class="a" x="45" y="65" width="68" height="16" rx="1.5" />
          <path class="l" d="M52 73h34M52 93h44M52 111h30" />
          <path class="s" d="m102 69 4 4-4 4" />
          <rect class="o" x="122" y="60" width="78" height="44" rx="1.5" />
          <path class="l" d="M134 73h40M134 91h30" />
        }
        @case ('mention') {
          <rect class="o" x="40" y="86" width="160" height="36" rx="1.5" />
          <path class="l" d="M52 104h40" />
          <path class="lk" d="M100 104h34" />
          <rect class="o" x="96" y="26" width="92" height="52" rx="1.5" />
          <rect class="a" x="101" y="31" width="82" height="18" rx="1.5" />
          <circle class="a2" cx="112" cy="40" r="5" />
          <circle class="a2" cx="112" cy="63" r="5" />
          <path class="l" d="M122 40h40M122 63h30" />
        }
        @case ('multi-select') {
          <rect class="o" x="40" y="28" width="160" height="30" rx="1.5" />
          <rect class="k" x="46" y="34" width="44" height="18" rx="9" />
          <path class="wl" d="M56 43h24" />
          <rect class="k" x="94" y="34" width="44" height="18" rx="9" />
          <path class="wl" d="M104 43h24" />
          <path class="s" d="m180 40 5 5 5-5" />
          <rect class="o" x="40" y="64" width="160" height="60" rx="1.5" />
          @for (y of [80, 96, 112]; track y) {
            <rect [class]="y === 112 ? 'o' : 'k'" x="50" [attr.y]="y - 5" width="10" height="10" rx="1.5" />
            <path class="l" [attr.d]="'M68 ' + y + 'h' + (y === 96 ? 60 : 80)" />
          }
        }
        @case ('tree-select') {
          <rect class="o" x="50" y="24" width="140" height="28" rx="1.5" />
          <path class="l" d="M62 38h50" />
          <path class="s" d="m170 35 5 5 5-5" />
          <rect class="o" x="50" y="58" width="140" height="68" rx="1.5" />
          <path class="s" d="m60 70 4 4 4-4" />
          <path class="l" d="M76 74h50" />
          <path class="line" d="M64 82v32M64 96h12M64 114h12" />
          <path class="l" d="M86 96h50" />
          <path class="lk" d="M86 114h40" />
        }
        @case ('input-group') {
          <rect class="a" x="40" y="58" width="34" height="34" rx="1.5" />
          <path class="s" d="M57 68v14M50 75h14" />
          <rect class="o" x="74" y="58" width="92" height="34" />
          <path class="l" d="M86 75h46" />
          <rect class="k" x="166" y="58" width="34" height="34" rx="1.5" />
          <path class="w" d="m177 75 5 5 8-10" />
        }
        @case ('input-mask') {
          <rect class="o" x="40" y="58" width="160" height="34" rx="1.5" />
          <path class="lk" d="M54 75h12M72 75h12" />
          <path class="s" d="M92 83l6-16" />
          <path class="lk" d="M106 75h12" />
          <path class="l" d="M124 75h12" />
          <path class="s" d="M144 83l6-16" />
          <path class="l" d="M158 75h28" />
        }
        @case ('input-number') {
          <rect class="o" x="50" y="58" width="140" height="34" rx="1.5" />
          <path class="lk" d="M64 75h30" />
          <path class="line" d="M156 58v34M156 75h34" />
          <path class="s" d="m168 69 5-4 5 4M168 81l5 4 5-4" />
        }
        @case ('input-password') {
          <rect class="o" x="50" y="58" width="140" height="34" rx="1.5" />
          @for (x of [66, 80, 94, 108, 122]; track x) {
            <circle class="k" [attr.cx]="x" cy="75" r="4" />
          }
          <path class="s" d="M160 75c4-6 8-8 12-8s8 2 12 8c-4 6-8 8-12 8s-8-2-12-8z" />
          <circle class="k" cx="172" cy="75" r="3" />
        }
        @case ('key-filter') {
          <rect class="o" x="50" y="34" width="140" height="34" rx="1.5" />
          <path class="lk" d="M64 51h44" />
          <path class="s" d="M114 43v16" />
          <rect class="o" x="74" y="86" width="28" height="28" rx="1.5" />
          <path class="s" d="M82 100h12M88 94v12" />
          <rect class="k" x="106" y="86" width="28" height="28" rx="1.5" />
          <path class="w" d="m114 100 4 4 7-8" />
          <rect class="o" x="138" y="86" width="28" height="28" rx="1.5" />
          <path class="s" d="m147 95 10 10M157 95l-10 10" />
        }
        @case ('select-button') {
          <rect class="o" x="36" y="58" width="168" height="34" rx="1.5" />
          <rect class="k" x="92" y="58" width="56" height="34" />
          <path class="l" d="M50 75h28M162 75h28" />
          <path class="wl" d="M106 75h28" />
        }
        @case ('toggle-button') {
          <rect class="o" x="48" y="55" width="60" height="40" rx="1.5" />
          <path class="s" transform="translate(78 76)" d="M0-10 2.9-3.6 9.8-3.1 4.5 1.3 6.1 8.1 0 4.4-6.1 8.1-4.5 1.3-9.8-3.1-2.9-3.6z" />
          <path class="s" d="M116 75h8m-3-3 3 3-3 3" style="opacity: 0.5" />
          <rect class="k" x="132" y="55" width="60" height="40" rx="1.5" />
          <path class="wf" transform="translate(162 76)" d="M0-10 2.9-3.6 9.8-3.1 4.5 1.3 6.1 8.1 0 4.4-6.1 8.1-4.5 1.3-9.8-3.1-2.9-3.6z" />
        }
        @case ('text-editor') {
          <rect class="o" x="40" y="22" width="160" height="108" rx="1.5" />
          <path class="line" d="M40 46h160" />
          <path class="s" d="M52 29v10h5a2.5 2.5 0 0 0 0-5 2.5 2.5 0 0 0 0-5zM74 29l-3 10M80 29v5a4 4 0 0 0 8 0v-5" />
          <path class="line" d="M98 28v12" />
          <path class="s" d="M106 31h14M106 37h10M128 31h14M128 37h14" />
          <path class="lk" d="M54 62h60" />
          <path class="l" d="M54 78h120M54 94h100M54 110h70" />
        }
        @case ('copy') {
          <rect class="o" x="44" y="58" width="152" height="34" rx="1.5" />
          <path class="l" d="M58 75h70" />
          <rect class="k" x="154" y="62" width="36" height="26" rx="1.5" />
          <rect class="w" x="166" y="70" width="9" height="11" rx="1.5" />
          <path class="w" d="M169 70v-2a1.5 1.5 0 0 1 1.5-1.5h6a1.5 1.5 0 0 1 1.5 1.5v8a1.5 1.5 0 0 1-1.5 1.5H175" />
        }
        @case ('scroll-top') {
          <rect class="o" x="60" y="18" width="120" height="114" rx="1.5" />
          <path class="l" d="M74 36h70M74 52h80M74 68h60M74 84h50" />
          <path class="track" d="M170 28v94" style="stroke-width: 4" />
          <path class="trackk" d="M170 92v22" style="stroke-width: 4" />
          <circle class="k" cx="140" cy="108" r="14" />
          <path class="w" d="M140 115v-14m-6 6 6-6 6 6" />
        }
        @case ('dock') {
          <rect class="o" x="44" y="88" width="152" height="34" rx="1.5" />
          <rect class="a2" x="56" y="96" width="18" height="18" rx="1.5" />
          <rect class="a2" x="82" y="96" width="18" height="18" rx="1.5" />
          <rect class="k" x="106" y="84" width="28" height="28" rx="1.5" />
          <rect class="a2" x="140" y="96" width="18" height="18" rx="1.5" />
          <rect class="a2" x="166" y="96" width="18" height="18" rx="1.5" />
          <circle class="k" cx="120" cy="118" r="2" />
          <rect class="o" x="94" y="48" width="52" height="22" rx="1.5" />
          <path class="l" d="M106 59h28" />
        }
        @case ('mega-menu') {
          <rect class="o" x="30" y="20" width="180" height="26" rx="1.5" />
          <path class="lk" d="M44 33h24" />
          <path class="l" d="M80 33h24M116 33h24" />
          <rect class="o" x="30" y="52" width="180" height="76" rx="1.5" />
          @for (x of [44, 102, 160]; track x) {
            <path class="lk" [attr.d]="'M' + x + ' 68h32'" />
            <path class="l" [attr.d]="'M' + x + ' 86h40M' + x + ' 100h30M' + x + ' 114h36'" />
          }
        }
        @case ('toolbar') {
          <rect class="o" x="30" y="56" width="180" height="38" rx="1.5" />
          <rect class="a" x="38" y="63" width="24" height="24" rx="1.5" />
          <rect class="a" x="66" y="63" width="24" height="24" rx="1.5" />
          <rect class="a" x="94" y="63" width="24" height="24" rx="1.5" />
          <path class="line" d="M126 63v24" />
          <rect class="a" x="134" y="63" width="24" height="24" rx="1.5" />
          <rect class="k" x="166" y="63" width="36" height="24" rx="1.5" />
          <path class="wl" d="M176 75h16" />
        }
        @case ('context-menu') {
          <rect class="o" x="86" y="34" width="100" height="96" rx="1.5" />
          <rect class="a" x="92" y="57" width="88" height="18" rx="1.5" />
          <path class="l" d="M100 47h50M100 66h60M100 87h40" />
          <path class="line" d="M86 99h100" />
          <path class="l" d="M100 114h54" />
          <path class="k" d="M62 20v32l8-7 6 13 5-2-6-13h10z" />
        }
        @case ('tiered-menu') {
          <rect class="o" x="36" y="26" width="90" height="98" rx="1.5" />
          <path class="l" d="M48 42h50M48 90h46M48 108h40" />
          <rect class="a" x="42" y="57" width="78" height="18" rx="1.5" />
          <path class="lk" d="M48 66h44" />
          <path class="s" d="m108 62 4 4-4 4" />
          <rect class="o" x="130" y="52" width="76" height="66" rx="1.5" />
          <path class="l" d="M142 68h44M142 86h36M142 104h48" />
        }
        @case ('table-of-contents') {
          <path class="track" d="M70 30v92" style="stroke-width: 3" />
          <path class="trackk" d="M70 52v20" style="stroke-width: 3" />
          <path class="l" d="M84 38h70" />
          <path class="lk" d="M84 62h60" />
          <path class="l" d="M98 86h56M98 104h44M84 122h66" />
        }
        @case ('aspect-ratio') {
          <rect class="a" x="44" y="32" width="152" height="86" rx="1.5" />
          <path class="s" d="M54 52V42h10M186 98v10h-10" />
          <rect class="k" x="96" y="64" width="48" height="22" rx="11" />
          <path class="wl" d="M108 75h24" />
        }
        @case ('collapsible') {
          <rect class="o" x="44" y="28" width="152" height="32" rx="1.5" />
          <path class="lk" d="M58 44h60" />
          <path class="s" d="m176 47 5-5 5 5" />
          <rect class="a" x="44" y="66" width="152" height="56" rx="1.5" />
          <path class="l" d="M58 84h110M58 102h90" />
        }
        @case ('fieldset') {
          <rect class="o" x="40" y="34" width="160" height="90" rx="1.5" />
          <rect class="hole" x="52" y="26" width="68" height="16" />
          <path class="lk" d="M58 34h56" />
          <rect class="a" x="54" y="54" width="132" height="22" rx="1.5" />
          <rect class="a" x="54" y="86" width="132" height="22" rx="1.5" />
        }
        @case ('panel') {
          <rect class="o" x="44" y="22" width="152" height="108" rx="1.5" />
          <path class="line" d="M44 50h152" />
          <path class="lk" d="M58 36h50" />
          <path class="s" d="M172 36h12" />
          <path class="l" d="M58 68h110M58 84h124M58 100h90M58 116h60" />
        }
        @case ('inplace') {
          <path class="lk" d="M62 52h70" />
          <path class="s" d="M60 62h76" stroke-dasharray="3 4" />
          <path class="s" d="m148 58 12-12 6 6-12 12h-6z" />
          <rect class="o" x="60" y="84" width="120" height="30" rx="1.5" />
          <path class="l" d="M72 99h50" />
          <path class="s" d="M126 91v16" />
        }
        @case ('scroll-area') {
          <rect class="o" x="54" y="22" width="132" height="108" rx="1.5" />
          <path class="l" d="M68 38h80M68 56h90M68 74h70M68 92h86M68 110h60" />
          <path class="track" d="M174 32v88" style="stroke-width: 5" />
          <path class="trackk" d="M174 42v30" style="stroke-width: 5" />
        }
        @case ('confirm-popup') {
          <rect class="k" x="100" y="110" width="40" height="22" rx="1.5" />
          <path class="o" d="M56 20h128a5 5 0 0 1 5 5v64a5 5 0 0 1-5 5h-56l-8 8-8-8H56a5 5 0 0 1-5-5V25a5 5 0 0 1 5-5z" />
          <path class="l" d="M66 38h96" />
          <rect class="o" x="100" y="60" width="38" height="20" rx="1.5" />
          <rect class="k" x="142" y="60" width="38" height="20" rx="1.5" />
        }
        @case ('hover-card') {
          <path class="lk" d="M64 124h52" />
          <rect class="o" x="54" y="20" width="132" height="86" rx="1.5" />
          <circle class="a2" cx="80" cy="46" r="14" />
          <path class="lk" d="M102 42h56" />
          <path class="l" d="M102 54h40M68 78h100M68 92h70" />
        }
        @case ('tooltip') {
          <rect class="o" x="92" y="96" width="56" height="30" rx="1.5" />
          <path class="l" d="M106 111h28" />
          <path class="k" d="M84 40h72a5 5 0 0 1 5 5v24a5 5 0 0 1-5 5h-30l-6 7-6-7H84a5 5 0 0 1-5-5V45a5 5 0 0 1 5-5z" />
          <path class="wl" d="M94 57h52" />
        }
        @case ('notification-center') {
          <path class="s" d="M60 52a12 12 0 0 1 24 0c0 14 6 18 6 18H54s6-4 6-18zM68 74a4 4 0 0 0 8 0" />
          <circle class="k" cx="84" cy="40" r="6" />
          @for (y of [30, 62, 94]; track y) {
            <rect class="o" x="104" [attr.y]="y" width="100" height="26" rx="1.5" />
            <circle [class]="y === 30 ? 'k' : 'a2'" cx="117" [attr.cy]="y + 13" r="4" />
            <path class="l" [attr.d]="'M129 ' + (y + 13) + 'h' + (y === 62 ? 40 : 60)" />
          }
        }
        @case ('description-list') {
          @for (y of [36, 64, 92, 120]; track y) {
            <path class="lk" [attr.d]="'M50 ' + y + 'h36'" />
            <path class="l" [attr.d]="'M110 ' + y + 'h' + (y === 64 ? 50 : 76)" />
          }
          <path class="line" d="M44 50h152M44 78h152M44 106h152" />
        }
        @case ('order-list') {
          @for (y of [42, 70, 98]; track y) {
            <rect [class]="y === 70 ? 'a' : 'o'" x="44" [attr.y]="y - 11" width="118" height="22" rx="1.5" />
            <path class="l" [attr.d]="'M56 ' + y + 'h' + (y === 70 ? 60 : 76)" />
          }
          <rect class="k" x="172" y="44" width="24" height="24" rx="1.5" />
          <path class="w" d="m178 59 6-6 6 6" />
          <rect class="o" x="172" y="74" width="24" height="24" rx="1.5" />
          <path class="s" d="m178 83 6 6 6-6" />
        }
        @case ('pick-list') {
          <rect class="o" x="30" y="28" width="74" height="94" rx="1.5" />
          <rect class="o" x="136" y="28" width="74" height="94" rx="1.5" />
          <rect class="a" x="35" y="53" width="64" height="18" rx="1.5" />
          <path class="l" d="M40 44h44M40 62h50M40 80h40M146 44h44M146 62h36" />
          <rect class="k" x="110" y="54" width="20" height="20" rx="1.5" />
          <path class="w" d="m117 59 5 5-5 5" />
          <rect class="o" x="110" y="80" width="20" height="20" rx="1.5" />
          <path class="s" d="m123 85-5 5 5 5" />
        }
        @case ('sortable-list') {
          @for (y of [34, 64, 116]; track y) {
            <rect class="o" x="50" [attr.y]="y - 11" width="140" height="22" rx="1.5" />
            <path class="s" [attr.d]="'M62 ' + (y - 4) + 'h8M62 ' + y + 'h8M62 ' + (y + 4) + 'h8'" />
            <path class="l" [attr.d]="'M80 ' + y + 'h70'" />
          }
          <rect class="o" x="62" y="80" width="140" height="22" rx="1.5" style="filter: drop-shadow(0 6px 8px rgb(0 0 0 / 0.12))" />
          <path class="s" d="M74 87h8M74 91h8M74 95h8" />
          <path class="lk" d="M92 91h60" />
        }
        @case ('virtual-scroller') {
          <rect class="o" x="54" y="20" width="132" height="110" rx="1.5" />
          @for (y of [34, 52, 70, 88, 106]; track y) {
            <path class="l" [attr.d]="'M68 ' + y + 'h' + (y === 70 ? 60 : 80)" [style.opacity]="y === 34 || y === 106 ? 0.35 : 1" />
          }
          <path class="track" d="M174 30v90" style="stroke-width: 5" />
          <path class="trackk" d="M174 64v8" style="stroke-width: 5" />
          <path class="line" d="M54 120h108" stroke-dasharray="3 4" />
        }
        @case ('tree-table') {
          <rect class="o" x="30" y="24" width="180" height="102" rx="1.5" />
          <rect class="a" x="30" y="24" width="180" height="22" rx="1.5" />
          <path class="line" d="M30 72h180M30 99h180M130 24v102" />
          <path class="s" d="m40 56 4 4 4-4" />
          <path class="lk" d="M56 59h50" />
          <path class="line" d="M44 66v20h10" />
          <path class="l" d="M62 86h44M62 112h36M144 59h44M144 86h30M144 112h40" />
        }
        @case ('countdown') {
          <rect class="o" x="42" y="46" width="44" height="46" rx="1.5" />
          <rect class="o" x="98" y="46" width="44" height="46" rx="1.5" />
          <rect class="o" x="154" y="46" width="44" height="46" rx="1.5" />
          <path class="big" d="M56 69h16M112 69h16M168 69h16" style="stroke-width: 10" />
          <circle class="k" cx="92" cy="63" r="2.5" />
          <circle class="k" cx="92" cy="75" r="2.5" />
          <circle class="k" cx="148" cy="63" r="2.5" />
          <circle class="k" cx="148" cy="75" r="2.5" />
          <path class="l" d="M54 106h20M110 106h20M166 106h20" />
        }
        @case ('counting-number') {
          <path class="big" d="M64 70h76" style="stroke-width: 24" />
          <path class="s" d="M168 86V54m-10 10 10-10 10 10" style="stroke-width: 2.5" />
          <path class="l" d="M64 106h50" />
        }
        @case ('marker') {
          <path class="l" d="M44 50h150M44 100h100" />
          <rect class="a2" x="40" y="65" width="96" height="20" rx="1.5" />
          <path class="lk" d="M48 75h80" />
          <path class="l" d="M148 75h46" />
        }
        @case ('gallery') {
          <rect class="a" x="50" y="18" width="140" height="82" rx="1.5" />
          <path class="area" d="m60 92 30-32 22 20 18-14 50 26z" />
          <rect class="a2" x="50" y="108" width="32" height="22" rx="1.5" />
          <rect class="k" x="86" y="108" width="32" height="22" rx="1.5" />
          <rect class="a2" x="122" y="108" width="32" height="22" rx="1.5" />
          <rect class="a2" x="158" y="108" width="32" height="22" rx="1.5" />
        }
        @case ('image-editor') {
          <rect class="a" x="48" y="22" width="144" height="88" rx="1.5" />
          <path class="area" d="m58 102 34-36 24 22 20-16 46 30z" />
          <rect class="s" x="70" y="34" width="100" height="62" stroke-dasharray="4 3" />
          <path class="s" d="M66 44V30h14M174 44V30h-14M66 86v14h14M174 86v14h-14" style="stroke-width: 3" />
          <path class="track" d="M84 126h72" style="stroke-width: 4" />
          <circle class="k" cx="124" cy="126" r="5" />
        }
        @case ('block-ui') {
          <rect class="o" x="44" y="24" width="152" height="102" rx="1.5" />
          <path class="l" d="M58 42h80M58 58h110M58 74h70M58 90h90" />
          <rect x="44" y="24" width="152" height="102" rx="1.5" style="fill: color-mix(in oklab, var(--site-ink) 12%, transparent)" />
          <rect class="k" x="106" y="72" width="28" height="22" rx="1.5" />
          <path class="s" d="M112 72v-6a8 8 0 0 1 16 0v6" />
        }
        @case ('message') {
          <rect class="a" x="40" y="58" width="160" height="34" rx="1.5" />
          <path class="s" d="M42 60v30" style="stroke-width: 4" />
          <circle class="s" cx="62" cy="75" r="7" />
          <path class="s" d="M62 72v3M62 78.5v.5" />
          <path class="lk" d="M78 75h40" />
          <path class="l" d="M124 75h56" />
        }
        @case ('meter-group') {
          <rect class="k" x="40" y="58" width="70" height="14" rx="1.5" />
          <rect class="a2" x="112" y="58" width="44" height="14" rx="1.5" />
          <rect class="a" x="158" y="58" width="42" height="14" rx="1.5" />
          <rect class="k" x="40" y="90" width="8" height="8" rx="1.5" />
          <path class="l" d="M56 94h24" />
          <rect class="a2" x="92" y="90" width="8" height="8" rx="1.5" />
          <path class="l" d="M108 94h24" />
          <rect class="a" x="144" y="90" width="8" height="8" rx="1.5" />
          <path class="l" d="M160 94h24" />
        }
        @case ('tag') {
          <rect class="k" x="58" y="63" width="52" height="24" rx="1.5" />
          <path class="wl" d="M70 75h28" />
          <rect class="o" x="118" y="63" width="66" height="24" rx="1.5" />
          <path class="l" d="M128 75h30" />
          <path class="s" d="m168 71 8 8M176 71l-8 8" />
        }
        @case ('attachment') {
          <rect class="o" x="50" y="50" width="140" height="50" rx="1.5" />
          <rect class="a" x="58" y="58" width="34" height="34" rx="1.5" />
          <path class="s" d="M68 65h9l6 6v15H68z" />
          <path class="lk" d="M102 68h56" />
          <path class="l" d="M102 82h30" />
          <path class="s" d="m172 70 8 8M180 70l-8 8" />
        }
        @case ('bubble') {
          <path class="k" d="M66 34h108a8 8 0 0 1 8 8v42a8 8 0 0 1-8 8H86l-16 16V92h-4a8 8 0 0 1-8-8V42a8 8 0 0 1 8-8z" />
          <path class="wl" d="M76 54h84M76 72h56" />
        }
        @case ('checkpoint') {
          <path class="line" d="M60 26v98" />
          <circle class="o" cx="60" cy="40" r="6" />
          <path class="l" d="M78 40h70" />
          <circle class="k" cx="60" cy="75" r="8" />
          <path class="s" d="M80 86V64h34l-6 6 6 6H80" />
          <circle class="o" cx="60" cy="110" r="6" />
          <path class="l" d="M78 110h56" />
        }
        @case ('context') {
          <circle class="track" cx="120" cy="68" r="34" style="stroke-width: 10" />
          <path class="trackk" d="M120 34a34 34 0 0 1 33 42" style="stroke-width: 10; stroke-linecap: butt" />
          <path class="lk" d="M110 68h20" />
          <path class="l" d="M92 124h56" />
        }
        @case ('inline-citation') {
          <path class="l" d="M44 50h152M44 75h96M44 100h120" />
          <rect class="k" x="146" y="65" width="22" height="20" rx="1.5" />
          <path class="wl" d="M153 75h8" />
          <rect class="o" x="172" y="90" width="22" height="20" rx="1.5" />
          <path class="s" d="M179 100h8" />
        }
        @case ('plan') {
          <rect class="o" x="44" y="20" width="152" height="110" rx="1.5" />
          <path class="lk" d="M58 38h60" />
          @for (y of [62, 86, 110]; track y) {
            <circle [class]="y === 62 ? 'k' : 'o'" cx="64" [attr.cy]="y" r="7" />
            <path class="l" [attr.d]="'M80 ' + y + 'h' + (y === 86 ? 60 : 90)" />
          }
          <path class="w" d="m61 62 2 2 4-4" />
        }
        @case ('queue') {
          @for (y of [32, 60, 88, 116]; track y) {
            <rect [class]="y === 32 ? 'k' : 'o'" x="56" [attr.y]="y - 10" width="128" height="20" rx="1.5" [style.opacity]="1 - (y - 32) / 220" />
            <path [class]="y === 32 ? 'wl' : 'l'" [attr.d]="'M68 ' + y + 'h' + (y === 60 ? 50 : 70)" />
          }
        }
        @case ('subagent') {
          <rect class="k" x="94" y="20" width="52" height="28" rx="1.5" />
          <path class="wl" d="M108 34h24" />
          <path class="line" d="M120 48v14M66 62h108M66 62v14M120 62v14M174 62v14" />
          @for (x of [44, 98, 152]; track x) {
            <rect class="o" [attr.x]="x" y="76" width="44" height="28" rx="1.5" />
            <path class="l" [attr.d]="'M' + (x + 10) + ' 90h24'" />
          }
        }
        @case ('task') {
          <rect class="o" x="44" y="28" width="152" height="94" rx="1.5" />
          <path class="s" d="m56 46 4 4 4-4" />
          <path class="lk" d="M72 48h70" />
          <path class="line" d="M60 60v48" />
          <path class="l" d="M72 72h80M72 90h60M72 108h90" />
          <circle class="k" cx="182" cy="48" r="5" />
        }
        @case ('test-results') {
          <rect class="k" x="40" y="26" width="104" height="8" rx="1.5" />
          <rect class="a2" x="148" y="26" width="52" height="8" rx="1.5" />
          @for (y of [58, 84, 110]; track y) {
            @if (y === 84) {
              <circle class="o" cx="52" [attr.cy]="y" r="8" />
              <path class="s" d="m49 81 6 6M55 81l-6 6" />
            } @else {
              <circle class="k" cx="52" [attr.cy]="y" r="8" />
              <path class="w" [attr.d]="'m48 ' + y + ' 3 3 5-6'" />
            }
            <path class="l" [attr.d]="'M70 ' + y + 'h' + (y === 84 ? 70 : 100)" />
          }
        }
        @case ('reasoning') {
          <path class="s" d="m50 34 4 4-4 4" />
          <path class="lk" d="M62 38h60" />
          <circle class="k" cx="134" cy="38" r="2.5" />
          <circle class="a2" cx="144" cy="38" r="2.5" />
          <circle class="a2" cx="154" cy="38" r="2.5" />
          <path class="line" d="M54 54v68" />
          <path class="l" d="M66 62h110M66 80h90M66 98h120M66 116h70" style="opacity: 0.7" />
        }
        @case ('sources') {
          @for (y of [36, 75, 114]; track y) {
            <rect class="o" x="44" [attr.y]="y - 15" width="152" height="30" rx="1.5" />
            <rect [class]="y === 36 ? 'k' : 'a2'" x="54" [attr.y]="y - 6" width="12" height="12" rx="1.5" />
            <path class="lk" [attr.d]="'M76 ' + (y - 3) + 'h50'" style="stroke-width: 4" />
            <path class="l" [attr.d]="'M76 ' + (y + 6) + 'h80'" style="stroke-width: 3" />
          }
        }
        @case ('tool') {
          <rect class="o" x="44" y="22" width="152" height="106" rx="1.5" />
          <path class="line" d="M44 50h152" />
          <path class="s" transform="translate(54 27) scale(0.72)" d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" style="stroke-width: 2.6" />
          <path class="lk" d="M80 36h50" />
          <rect class="k" x="158" y="30" width="28" height="12" rx="6" />
          <path class="s" d="m60 64-5 5 5 5M70 64l5 5-5 5" />
          <path class="l" d="M84 69h70" />
          <path class="line" d="M56 84h128" stroke-dasharray="3 3" />
          <path class="w" d="m58 100 3 3 5-6" style="stroke: var(--site-ink)" />
          <path class="l" d="M76 100h80M76 116h56" />
        }
        @case ('trace') {
          <path class="line" d="M40 24v104" />
          <rect class="k" x="48" y="28" width="148" height="12" rx="1.5" />
          <rect class="a2" x="60" y="50" width="70" height="12" rx="1.5" />
          <rect class="a2" x="72" y="72" width="40" height="12" rx="1.5" />
          <rect class="a2" x="134" y="94" width="56" height="12" rx="1.5" />
          <rect class="a" x="140" y="114" width="26" height="10" rx="1.5" />
        }
        @case ('suggestion') {
          <rect class="o" x="36" y="44" width="72" height="28" rx="14" />
          <path class="l" d="M52 58h40" />
          <rect class="o" x="114" y="44" width="90" height="28" rx="14" />
          <path class="l" d="M130 58h58" />
          <rect class="o" x="56" y="80" width="84" height="28" rx="14" />
          <path class="l" d="M72 94h52" />
          <rect class="k" x="146" y="80" width="40" height="28" rx="14" />
          <path class="w" d="M160 94h12m-4-4 4 4-4 4" />
        }
        @case ('candlestick-chart') {
          <path class="line" d="M36 124h168" />
          <path class="s" d="M56 36v58M86 48v62M116 28v54M146 52v60M176 24v48" />
          <rect class="k" x="48" y="52" width="16" height="28" rx="1.5" />
          <rect class="o" x="78" y="66" width="16" height="30" rx="1.5" />
          <rect class="k" x="108" y="40" width="16" height="26" rx="1.5" />
          <rect class="o" x="138" y="64" width="16" height="32" rx="1.5" />
          <rect class="k" x="168" y="32" width="16" height="24" rx="1.5" />
        }
        @case ('combo-chart') {
          <path class="line" d="M36 120h168" />
          <rect class="a2" x="40" y="70" width="20" height="50" rx="1.5" />
          <rect class="a2" x="74" y="86" width="20" height="34" rx="1.5" />
          <rect class="a2" x="108" y="58" width="20" height="62" rx="1.5" />
          <rect class="a2" x="142" y="76" width="20" height="44" rx="1.5" />
          <rect class="a2" x="176" y="50" width="20" height="70" rx="1.5" />
          <path class="s" d="m50 60 34 12 34-30 34 14 34-26" style="stroke-width: 2.5" />
          <circle class="k" cx="50" cy="60" r="3.5" />
          <circle class="k" cx="84" cy="72" r="3.5" />
          <circle class="k" cx="118" cy="42" r="3.5" />
          <circle class="k" cx="152" cy="56" r="3.5" />
          <circle class="k" cx="186" cy="30" r="3.5" />
        }
        @case ('waterfall-chart') {
          <path class="line" d="M36 124h168" />
          <rect class="k" x="44" y="60" width="22" height="64" rx="1.5" />
          <rect class="a2" x="74" y="38" width="22" height="22" rx="1.5" />
          <rect class="o" x="104" y="38" width="22" height="34" rx="1.5" />
          <rect class="a2" x="134" y="26" width="22" height="46" rx="1.5" />
          <rect class="k" x="164" y="26" width="22" height="98" rx="1.5" />
          <path class="line" d="M66 60h8M96 38h8M126 72h8M156 26h8" />
        }
        @case ('chart-sync') {
          <path class="line" d="M36 66h168M36 124h168" />
          <path class="s" d="m36 56 30-18 28 8 30-22 30 12 30-14 20 6" />
          <path class="area" d="m36 116 30-12 28 6 30-26 30 10 30-20 20 4v46H36z" />
          <path class="s" d="M124 20v106" stroke-dasharray="3 3" />
          <circle class="k" cx="124" cy="24" r="3.5" />
          <circle class="k" cx="124" cy="84" r="3.5" />
        }
        @case ('function-plot') {
          <path class="line" d="M60 20v110M90 20v110M150 20v110M180 20v110M30 45h180M30 105h180" style="opacity: 0.45" />
          <path class="line" d="M30 75h180M120 20v110" />
          <path class="s" d="M34 122C70 122 90 28 120 75s50-40 86-50" style="stroke-width: 2.5" />
        }
        @case ('range-area-chart') {
          <path class="line" d="M36 124h168M36 24v100" />
          <path class="area" d="m36 70 30-22 28 8 30-26 30 12 30-18 20 4v40l-20 6-30-6-30 14-30-6-28 18-30-8z" />
          <path class="s" d="m36 90 30-18 28 10 30-22 30 12 30-14 20 6" />
        }
        @case ('scatter-chart') {
          <path class="line" d="M36 124h168M36 24v100" />
          @for (p of [[52, 108], [66, 96], [78, 102], [92, 84], [104, 90], [116, 72], [130, 78], [142, 58], [156, 64], [170, 46], [184, 40], [98, 62], [150, 94]]; track p[0]) {
            <circle [class]="p[0] % 3 === 0 ? 'k' : 'a2'" [attr.cx]="p[0]" [attr.cy]="p[1]" r="4" />
          }
        }
        @case ('polar-chart') {
          <circle class="line" cx="120" cy="75" r="50" />
          <circle class="line" cx="120" cy="75" r="30" />
          <path class="k" d="M120 75V35a40 40 0 0 1 28.3 11.7z" />
          <path class="a2" d="m120 75 35.4-35.4A50 50 0 0 1 170 75z" />
          <path class="a2" d="M120 75h26a26 26 0 0 1-26 26z" />
          <path class="a2" d="M120 75v20a20 20 0 0 1-20-20z" style="opacity: 0.6" />
          <path class="a2" d="M120 75H84a36 36 0 0 1 36-36z" style="opacity: 0.8" />
        }
        @case ('treemap-chart') {
          <rect class="k" x="36" y="24" width="88" height="102" rx="1.5" />
          <rect class="a2" x="128" y="24" width="76" height="56" rx="1.5" />
          <rect class="a" x="128" y="84" width="38" height="42" rx="1.5" />
          <rect class="a2" x="170" y="84" width="34" height="20" rx="1.5" style="opacity: 0.7" />
          <rect class="a" x="170" y="108" width="34" height="18" rx="1.5" />
        }
        @case ('scatter-3d-chart') {
          <path class="line" d="m70 110 50 20 70-26M70 110V30M120 130V50" />
          <path class="line" d="m70 110 70-26 50 20" style="opacity: 0.5" />
          @for (p of [[90, 80], [104, 64], [120, 92], [134, 56], [148, 74], [162, 48], [112, 44], [176, 66]]; track p[0]) {
            <circle [class]="p[0] % 4 === 0 ? 'k' : 'a2'" [attr.cx]="p[0]" [attr.cy]="p[1]" r="4.5" />
          }
        }
        @case ('surface-chart') {
          <path class="line" d="m50 112 70 22 70-22-70-22z" />
          <path class="area" d="M50 80c20-22 40 6 70-14s50 10 70-6v24c-20 14-40-10-70 10s-50-8-70 10z" />
          <path class="s" d="M50 80c20-22 40 6 70-14s50 10 70-6M50 104c20-18 40 8 70-10s50 8 70-10" />
          <path class="s" d="M50 80v24M120 66v28M190 60v24" style="opacity: 0.4" />
        }
        @case ('split-button') {
          <rect class="k" x="56" y="34" width="100" height="32" rx="1.5" />
          <path class="wl" d="M72 50h50" />
          <path d="M132 38v24" style="stroke: var(--site-card); stroke-width: 1; opacity: 0.5" />
          <path class="w" d="m139 47 5 5 5-5" />
          <rect class="o" x="96" y="72" width="88" height="56" rx="1.5" />
          <rect class="a" x="101" y="77" width="78" height="15" rx="1.5" />
          <path class="l" d="M110 85h44M110 102h52M110 118h36" />
        }
        @case ('resizable') {
          <rect class="o" x="34" y="26" width="172" height="98" rx="1.5" />
          <rect class="a" x="34" y="26" width="92" height="98" rx="1.5" />
          <path class="line" d="M126 26v98" />
          <rect class="k" x="120" y="60" width="12" height="30" rx="1.5" />
          <path class="w" d="M124 68v14M128 68v14" style="stroke-width: 1.25" />
          <path class="l" d="M48 44h56M48 60h44M142 44h48M142 60h36" />
          <path class="s" d="m100 108-6-5 6-5M152 98l6 5-6 5M94 103h64" style="opacity: 0.55" />
        }
        @case ('confirm-dialog') {
          <rect class="scrim" x="0" y="0" width="240" height="150" />
          <rect class="o" x="64" y="20" width="112" height="110" rx="1.5" />
          <circle class="a" cx="120" cy="46" r="14" />
          <path class="s" d="M120 39v9M120 53v.5" style="stroke-width: 2.5" />
          <path class="lk" d="M96 74h48" />
          <path class="l" d="M86 88h68" />
          <rect class="o" x="78" y="102" width="40" height="18" rx="1.5" />
          <rect class="k" x="122" y="102" width="40" height="18" rx="1.5" />
        }
        @case ('bar-3d-chart') {
          <path class="line" d="m40 118 90 24 70-34-90-22z" />
          @for (b of [[56, 30], [86, 56], [116, 40], [146, 72]]; track b[0]) {
            <path class="a2" [attr.d]="'M' + b[0] + ' ' + (122 - b[0] / 10) + 'v-' + b[1] + 'h20v' + b[1] + 'z'" />
            <path [class]="b[1] === 72 ? 'k' : 'a'" [attr.d]="'M' + (b[0] + 20) + ' ' + (122 - b[0] / 10) + 'v-' + b[1] + 'l10-6v' + b[1] + 'z'" />
            <path class="o" [attr.d]="'M' + b[0] + ' ' + (122 - b[0] / 10 - b[1]) + 'l10-6h20l-10 6z'" />
          }
        }
        @default {
          <path class="s" d="M88 50 66 75l22 25M152 50l22 25-22 25" />
          <path class="l" d="M106 75h28" />
        }
      }
    </svg>
  `,
  styles: `
    :host {
      position: relative;
      display: block;
      aspect-ratio: 16 / 10;
      overflow: hidden;
      border-radius: 3px;
      color: var(--site-ink);
      background: linear-gradient(165deg, var(--site-card), var(--site-frame));
      --t-surface: var(--site-card);
      --t-line: color-mix(in oklab, var(--site-ink) 28%, transparent);
      --t-soft: color-mix(in oklab, var(--site-ink) 9%, transparent);
      --t-mid: color-mix(in oklab, var(--site-ink) 18%, transparent);
    }

    /* Faint architectural grid. */
    :host::before {
      content: '';
      position: absolute;
      inset: 0;
      background-image:
        linear-gradient(var(--site-line) 1px, transparent 1px),
        linear-gradient(90deg, var(--site-line) 1px, transparent 1px);
      background-size: 24px 24px;
      opacity: 0.45;
      mask-image: radial-gradient(ellipse at 50% 45%, black 10%, transparent 75%);
    }

    svg {
      position: relative;
      display: block;
      width: 100%;
      height: 100%;
    }

    .o {
      fill: var(--t-surface);
      stroke: var(--t-line);
      stroke-width: 1.25;
    }
    .a {
      fill: var(--t-soft);
    }
    .a2 {
      fill: var(--t-mid);
    }
    .k {
      fill: var(--site-ink);
    }
    .hole,
    .wf {
      fill: var(--site-card);
    }
    .scrim {
      fill: color-mix(in oklab, var(--site-ink) 6%, transparent);
    }
    .l,
    .lk,
    .wl,
    .big {
      stroke-linecap: round;
    }
    .l {
      stroke: var(--t-mid);
      stroke-width: 5;
    }
    .lk {
      stroke: var(--site-ink);
      stroke-width: 5;
    }
    .wl {
      stroke: var(--site-card);
      stroke-width: 4;
      opacity: 0.8;
    }
    .big {
      stroke: var(--site-ink);
      stroke-width: 14;
    }
    .s,
    .w {
      fill: none;
      stroke-width: 2;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    .s {
      stroke: var(--site-ink);
    }
    .w {
      stroke: var(--site-card);
    }
    .line {
      fill: none;
      stroke: var(--t-line);
      stroke-width: 1.25;
    }
    .tab {
      stroke: var(--site-ink);
      stroke-width: 2.5;
    }
    .track,
    .trackk {
      fill: none;
      stroke-width: 8;
      stroke-linecap: round;
    }
    .track {
      stroke: var(--t-soft);
    }
    .trackk {
      stroke: var(--site-ink);
    }
    .dash {
      fill: var(--t-soft);
      stroke: var(--t-line);
      stroke-width: 1.25;
      stroke-dasharray: 5 4;
    }
    .area {
      fill: var(--t-soft);
    }
    .areak {
      fill: color-mix(in oklab, var(--site-ink) 22%, transparent);
      stroke: var(--site-ink);
      stroke-width: 1.5;
    }
    .spectrum {
      fill: var(--t-mid);
    }
    .hue {
      fill: var(--t-soft);
    }
    .heat {
      fill: var(--site-ink);
    }
    .h0 {
      opacity: 0.08;
    }
    .h1 {
      opacity: 0.2;
    }
    .h2 {
      opacity: 0.4;
    }
    .h3 {
      opacity: 0.75;
    }
  `,
})
export class ComponentThumbComponent {
  readonly slug = input.required<string>();
  protected readonly kind = computed(() => thumbKind(this.slug()));
}
