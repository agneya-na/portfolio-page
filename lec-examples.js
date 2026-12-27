/* Designs for the OpenLEC demo. The netlists were made from the RTL with Yosys. */
const LEC = {
BLOCK: String.raw`module gated_core (
    input            clk,
    input            rst,
    input            save,      // copy the count to always-on shadow registers
    input            restore,   // bring it back after power-up
    input            en,
    output reg [7:0] count,
    output           wrap
);
    reg [7:0] shadow;

    always @(posedge clk)
        if (save) shadow <= count;

    always @(posedge clk)
        if (rst)          count <= 8'd0;
        else if (restore) count <= shadow;
        else if (en)      count <= count + 8'd1;

    assign wrap = &count;
endmodule

module power_gated (
    input        clk,
    input        rst,
    input        iso_en,
    input        save_en,
    input        restore_en,
    input        en,
    output [7:0] count,
    output reg   wrapped
);
    wire [7:0] core_count;
    wire       core_wrap;

    gated_core u_core (
        .clk(clk), .rst(rst), .save(save_en), .restore(restore_en), .en(en),
        .count(core_count), .wrap(core_wrap)
    );

    // Isolation: while iso_en is high, u_core's outputs are held at 0.
    assign count = core_count & {8{~iso_en}};
    wire   wrap  = core_wrap & ~iso_en;

    always @(posedge clk)
        if (rst)       wrapped <= 1'b0;
        else if (wrap) wrapped <= 1'b1;
endmodule
`,
BLOCK_NET: String.raw`module gated_core(clk, rst, save, restore, en, count, wrap);
  input clk;
  wire clk;
  input rst;
  wire rst;
  input save;
  wire save;
  input restore;
  wire restore;
  input en;
  wire en;
  output [7:0] count;
  reg [7:0] count;
  output wrap;
  wire wrap;
  wire _00_;
  wire _01_;
  wire _02_;
  wire _03_;
  wire _04_;
  wire _05_;
  wire _06_;
  wire _07_;
  wire _08_;
  wire _09_;
  wire _10_;
  wire _11_;
  wire _12_;
  wire _13_;
  wire _14_;
  wire _15_;
  wire _16_;
  wire _17_;
  wire _18_;
  wire _19_;
  wire _20_;
  wire _21_;
  wire _22_;
  reg [7:0] shadow;
  assign _01_ = ~count[0];
  assign _00_ = restore | en;
  assign _22_ = restore ? shadow[7] : _08_;
  assign _15_ = restore ? shadow[0] : _01_;
  assign _09_ = count[0] ^ count[1];
  assign _16_ = restore ? shadow[1] : _09_;
  assign _10_ = count[2] ^ _02_;
  assign _17_ = restore ? shadow[2] : _10_;
  assign _11_ = count[3] ^ _03_;
  assign _18_ = restore ? shadow[3] : _11_;
  assign _12_ = count[4] ^ _04_;
  assign _19_ = restore ? shadow[4] : _12_;
  assign _02_ = count[0] & count[1];
  assign _13_ = count[5] ^ _05_;
  assign _20_ = restore ? shadow[5] : _13_;
  assign _14_ = count[6] ^ _06_;
  assign _21_ = restore ? shadow[6] : _14_;
  assign _03_ = count[2] & _02_;
  assign _04_ = count[3] & _03_;
  assign _05_ = count[4] & _04_;
  assign _06_ = count[5] & _05_;
  assign _07_ = count[6] & _06_;
  assign wrap = count[7] & _07_;
  assign _08_ = count[7] ^ _07_;
  always @(posedge clk)
    if (save) shadow[5] <= count[5];
  always @(posedge clk)
    if (save) shadow[6] <= count[6];
  always @(posedge clk)
    if (save) shadow[7] <= count[7];
  always @(posedge clk)
    if (rst) count[0] <= 1'h0;
    else if (_00_) count[0] <= _15_;
  always @(posedge clk)
    if (rst) count[1] <= 1'h0;
    else if (_00_) count[1] <= _16_;
  always @(posedge clk)
    if (rst) count[2] <= 1'h0;
    else if (_00_) count[2] <= _17_;
  always @(posedge clk)
    if (rst) count[3] <= 1'h0;
    else if (_00_) count[3] <= _18_;
  always @(posedge clk)
    if (rst) count[4] <= 1'h0;
    else if (_00_) count[4] <= _19_;
  always @(posedge clk)
    if (rst) count[5] <= 1'h0;
    else if (_00_) count[5] <= _20_;
  always @(posedge clk)
    if (rst) count[6] <= 1'h0;
    else if (_00_) count[6] <= _21_;
  always @(posedge clk)
    if (rst) count[7] <= 1'h0;
    else if (_00_) count[7] <= _22_;
  always @(posedge clk)
    if (save) shadow[0] <= count[0];
  always @(posedge clk)
    if (save) shadow[1] <= count[1];
  always @(posedge clk)
    if (save) shadow[2] <= count[2];
  always @(posedge clk)
    if (save) shadow[3] <= count[3];
  always @(posedge clk)
    if (save) shadow[4] <= count[4];
endmodule

module power_gated(clk, rst, iso_en, save_en, restore_en, en, count, wrapped);
  input clk;
  wire clk;
  input rst;
  wire rst;
  input iso_en;
  wire iso_en;
  input save_en;
  wire save_en;
  input restore_en;
  wire restore_en;
  input en;
  wire en;
  output [7:0] count;
  wire [7:0] count;
  output wrapped;
  reg wrapped;
  wire [7:0] core_count;
  wire core_wrap;
  wire wrap;
  assign wrap = core_wrap & ~(iso_en);
  assign count[7] = core_count[7] & ~(iso_en);
  assign count[0] = core_count[0] & ~(iso_en);
  assign count[1] = core_count[1] & ~(iso_en);
  assign count[2] = core_count[2] & ~(iso_en);
  assign count[3] = core_count[3] & ~(iso_en);
  assign count[4] = core_count[4] & ~(iso_en);
  assign count[5] = core_count[5] & ~(iso_en);
  assign count[6] = core_count[6] & ~(iso_en);
  always @(posedge clk)
    if (rst) wrapped <= 1'h0;
    else if (wrap) wrapped <= 1'h1;
  gated_core u_core (
    .clk(clk),
    .count(core_count),
    .en(en),
    .restore(restore_en),
    .rst(rst),
    .save(save_en),
    .wrap(core_wrap)
  );
endmodule
`,
LEAKY: String.raw`module gated_core (
    input            clk,
    input            rst,
    input            save,      // copy the count to always-on shadow registers
    input            restore,   // bring it back after power-up
    input            en,
    output reg [7:0] count,
    output           wrap
);
    reg [7:0] shadow;

    always @(posedge clk)
        if (save) shadow <= count;

    always @(posedge clk)
        if (rst)          count <= 8'd0;
        else if (restore) count <= shadow;
        else if (en)      count <= count + 8'd1;

    assign wrap = &count;
endmodule

module power_gated (
    input        clk,
    input        rst,
    input        iso_en,
    input        save_en,
    input        restore_en,
    input        en,
    output [7:0] count,
    output reg   wrapped
);
    wire [7:0] core_count;
    wire       core_wrap;

    gated_core u_core (
        .clk(clk), .rst(rst), .save(save_en), .restore(restore_en), .en(en),
        .count(core_count), .wrap(core_wrap)
    );

    // Isolation: wrap is held at 0, but count was forgotten.
    assign count = core_count;
    wire   wrap  = core_wrap & ~iso_en;

    always @(posedge clk)
        if (rst)       wrapped <= 1'b0;
        else if (wrap) wrapped <= 1'b1;
endmodule
`,
LEAKY_NET: String.raw`module gated_core(clk, rst, save, restore, en, count, wrap);
  input clk;
  wire clk;
  input rst;
  wire rst;
  input save;
  wire save;
  input restore;
  wire restore;
  input en;
  wire en;
  output [7:0] count;
  reg [7:0] count;
  output wrap;
  wire wrap;
  wire _00_;
  wire _01_;
  wire _02_;
  wire _03_;
  wire _04_;
  wire _05_;
  wire _06_;
  wire _07_;
  wire _08_;
  wire _09_;
  wire _10_;
  wire _11_;
  wire _12_;
  wire _13_;
  wire _14_;
  wire _15_;
  wire _16_;
  wire _17_;
  wire _18_;
  wire _19_;
  wire _20_;
  wire _21_;
  wire _22_;
  reg [7:0] shadow;
  assign _01_ = ~count[0];
  assign _00_ = restore | en;
  assign _22_ = restore ? shadow[7] : _08_;
  assign _15_ = restore ? shadow[0] : _01_;
  assign _09_ = count[0] ^ count[1];
  assign _16_ = restore ? shadow[1] : _09_;
  assign _10_ = count[2] ^ _02_;
  assign _17_ = restore ? shadow[2] : _10_;
  assign _11_ = count[3] ^ _03_;
  assign _18_ = restore ? shadow[3] : _11_;
  assign _12_ = count[4] ^ _04_;
  assign _19_ = restore ? shadow[4] : _12_;
  assign _02_ = count[0] & count[1];
  assign _13_ = count[5] ^ _05_;
  assign _20_ = restore ? shadow[5] : _13_;
  assign _14_ = count[6] ^ _06_;
  assign _21_ = restore ? shadow[6] : _14_;
  assign _03_ = count[2] & _02_;
  assign _04_ = count[3] & _03_;
  assign _05_ = count[4] & _04_;
  assign _06_ = count[5] & _05_;
  assign _07_ = count[6] & _06_;
  assign wrap = count[7] & _07_;
  assign _08_ = count[7] ^ _07_;
  always @(posedge clk)
    if (save) shadow[5] <= count[5];
  always @(posedge clk)
    if (save) shadow[6] <= count[6];
  always @(posedge clk)
    if (save) shadow[7] <= count[7];
  always @(posedge clk)
    if (rst) count[0] <= 1'h0;
    else if (_00_) count[0] <= _15_;
  always @(posedge clk)
    if (rst) count[1] <= 1'h0;
    else if (_00_) count[1] <= _16_;
  always @(posedge clk)
    if (rst) count[2] <= 1'h0;
    else if (_00_) count[2] <= _17_;
  always @(posedge clk)
    if (rst) count[3] <= 1'h0;
    else if (_00_) count[3] <= _18_;
  always @(posedge clk)
    if (rst) count[4] <= 1'h0;
    else if (_00_) count[4] <= _19_;
  always @(posedge clk)
    if (rst) count[5] <= 1'h0;
    else if (_00_) count[5] <= _20_;
  always @(posedge clk)
    if (rst) count[6] <= 1'h0;
    else if (_00_) count[6] <= _21_;
  always @(posedge clk)
    if (rst) count[7] <= 1'h0;
    else if (_00_) count[7] <= _22_;
  always @(posedge clk)
    if (save) shadow[0] <= count[0];
  always @(posedge clk)
    if (save) shadow[1] <= count[1];
  always @(posedge clk)
    if (save) shadow[2] <= count[2];
  always @(posedge clk)
    if (save) shadow[3] <= count[3];
  always @(posedge clk)
    if (save) shadow[4] <= count[4];
endmodule

module power_gated(clk, rst, iso_en, save_en, restore_en, en, count, wrapped);
  input clk;
  wire clk;
  input rst;
  wire rst;
  input iso_en;
  wire iso_en;
  input save_en;
  wire save_en;
  input restore_en;
  wire restore_en;
  input en;
  wire en;
  output [7:0] count;
  wire [7:0] count;
  output wrapped;
  reg wrapped;
  wire [7:0] core_count;
  wire core_wrap;
  wire wrap;
  assign wrap = core_wrap & ~(iso_en);
  always @(posedge clk)
    if (rst) wrapped <= 1'h0;
    else if (wrap) wrapped <= 1'h1;
  gated_core u_core (
    .clk(clk),
    .count(core_count),
    .en(en),
    .restore(restore_en),
    .rst(rst),
    .save(save_en),
    .wrap(core_wrap)
  );
  assign count = core_count;
endmodule
`,
LOST: String.raw`module gated_core (
    input            clk,
    input            rst,
    input            save,      // never used
    input            restore,   // never used
    input            en,
    output reg [7:0] count,
    output           wrap
);
    always @(posedge clk)
        if (rst)          count <= 8'd0;
        else if (en)      count <= count + 8'd1;

    assign wrap = &count;
endmodule

module power_gated (
    input        clk,
    input        rst,
    input        iso_en,
    input        save_en,
    input        restore_en,
    input        en,
    output [7:0] count,
    output reg   wrapped
);
    wire [7:0] core_count;
    wire       core_wrap;

    gated_core u_core (
        .clk(clk), .rst(rst), .save(save_en), .restore(restore_en), .en(en),
        .count(core_count), .wrap(core_wrap)
    );

    // Isolation: while iso_en is high, u_core's outputs are held at 0.
    assign count = core_count & {8{~iso_en}};
    wire   wrap  = core_wrap & ~iso_en;

    always @(posedge clk)
        if (rst)       wrapped <= 1'b0;
        else if (wrap) wrapped <= 1'b1;
endmodule
`,
LOST_NET: String.raw`module gated_core(clk, rst, save, restore, en, count, wrap);
  input clk;
  wire clk;
  input rst;
  wire rst;
  input save;
  wire save;
  input restore;
  wire restore;
  input en;
  wire en;
  output [7:0] count;
  reg [7:0] count;
  output wrap;
  wire wrap;
  wire _00_;
  wire _01_;
  wire _02_;
  wire _03_;
  wire _04_;
  wire _05_;
  wire _06_;
  wire _07_;
  wire _08_;
  wire _09_;
  wire _10_;
  wire _11_;
  wire _12_;
  wire _13_;
  wire _14_;
  wire _15_;
  wire _16_;
  wire _17_;
  wire _18_;
  wire _19_;
  wire _20_;
  wire _21_;
  assign _06_ = ~count[0];
  assign _00_ = count[0] & count[1];
  assign _16_ = count[2] ^ _00_;
  assign _17_ = count[3] ^ _01_;
  assign _18_ = count[4] ^ _02_;
  assign _19_ = count[5] ^ _03_;
  assign _20_ = count[6] ^ _04_;
  assign _01_ = count[2] & _00_;
  assign _02_ = count[3] & _01_;
  assign _03_ = count[4] & _02_;
  assign _04_ = count[5] & _03_;
  assign _05_ = count[6] & _04_;
  assign wrap = count[7] & _05_;
  assign _21_ = count[7] ^ _05_;
  assign _15_ = count[0] ^ count[1];
  always @(posedge clk)
    if (rst) count[0] <= 1'h0;
    else if (en) count[0] <= _06_;
  always @(posedge clk)
    if (rst) count[1] <= 1'h0;
    else if (en) count[1] <= _15_;
  always @(posedge clk)
    if (rst) count[2] <= 1'h0;
    else if (en) count[2] <= _16_;
  always @(posedge clk)
    if (rst) count[3] <= 1'h0;
    else if (en) count[3] <= _17_;
  always @(posedge clk)
    if (rst) count[4] <= 1'h0;
    else if (en) count[4] <= _18_;
  always @(posedge clk)
    if (rst) count[5] <= 1'h0;
    else if (en) count[5] <= _19_;
  always @(posedge clk)
    if (rst) count[6] <= 1'h0;
    else if (en) count[6] <= _20_;
  always @(posedge clk)
    if (rst) count[7] <= 1'h0;
    else if (en) count[7] <= _21_;
  assign { _13_, _12_, _11_, _10_, _09_, _08_, _07_ } = count[7:1];
  assign _14_ = _06_;
endmodule

module power_gated(clk, rst, iso_en, save_en, restore_en, en, count, wrapped);
  input clk;
  wire clk;
  input rst;
  wire rst;
  input iso_en;
  wire iso_en;
  input save_en;
  wire save_en;
  input restore_en;
  wire restore_en;
  input en;
  wire en;
  output [7:0] count;
  wire [7:0] count;
  output wrapped;
  reg wrapped;
  wire core_count_0;
  wire core_count_1;
  wire core_count_2;
  wire core_count_3;
  wire core_count_4;
  wire core_count_5;
  wire core_count_6;
  wire core_count_7;
  wire core_wrap;
  wire wrap;
  assign wrap = core_wrap & ~(iso_en);
  assign count[7] = core_count_7 & ~(iso_en);
  assign count[0] = core_count_0 & ~(iso_en);
  assign count[1] = core_count_1 & ~(iso_en);
  assign count[2] = core_count_2 & ~(iso_en);
  assign count[3] = core_count_3 & ~(iso_en);
  assign count[4] = core_count_4 & ~(iso_en);
  assign count[5] = core_count_5 & ~(iso_en);
  assign count[6] = core_count_6 & ~(iso_en);
  always @(posedge clk)
    if (rst) wrapped <= 1'h0;
    else if (wrap) wrapped <= 1'h1;
  gated_core u_core (
    .clk(clk),
    .count({ core_count_7, core_count_6, core_count_5, core_count_4, core_count_3, core_count_2, core_count_1, core_count_0 }),
    .en(en),
    .restore(restore_en),
    .rst(rst),
    .save(save_en),
    .wrap(core_wrap)
  );
endmodule
`,
INTENT: String.raw`# power_gated: an always-on top level and one block that can be switched off
set_design_top power_gated

create_power_domain PD_TOP  -include_scope
create_power_domain PD_CORE -elements {u_core}

create_supply_net VDD
create_supply_net VDD_CORE -domain PD_CORE
create_supply_net VSS

set_isolation iso_core \
    -domain PD_CORE \
    -applies_to outputs \
    -clamp_value 0 \
    -isolation_signal iso_en \
    -isolation_sense high \
    -location parent

set_retention ret_core \
    -domain PD_CORE \
    -retention_power_net VDD \
    -save_signal save_en \
    -restore_signal restore_en
`,
TIMES: String.raw`module vedic_mul4bit (
    input  [3:0] A, B,
    output [7:0] mult
);
    assign mult = A * B;
endmodule
`,
VEDIC: String.raw`module vedic_mul4bit (
    input  [3:0] A, B,
    output [7:0] mult
);
    wire [3:0] q0, q1, q2, q3;
    wire [4:0] temp1, temp2, top;

    vedic_mul2bit V0 (A[1:0], B[1:0], q0);
    vedic_mul2bit V1 (A[3:2], B[1:0], q1);
    vedic_mul2bit V2 (A[1:0], B[3:2], q2);
    vedic_mul2bit V3 (A[3:2], B[3:2], q3);

    assign temp1 = {1'b0, q1} + {1'b0, q2};
    assign temp2 = temp1     + {3'b0, q0[3:2]};
    assign top   = {1'b0, q3} + {2'b0, temp2[4:2]};

    assign mult[1:0] = q0[1:0];
    assign mult[3:2] = temp2[1:0];
    assign mult[7:4] = top[3:0];

endmodule

module vedic_mul2bit (
    input  [1:0] A, B,
    output [3:0] val
);
    wire w0, w1, w2, w3, s, c;

    assign w0 = A[0] & B[0];
    assign w1 = A[1] & B[0];
    assign w2 = A[0] & B[1];
    assign w3 = A[1] & B[1];

    assign {c, s} = w1 + w2;

    assign val[0]     = w0;
    assign val[1]     = s;
    assign {val[3], val[2]} = w3 + c;

endmodule
`,
CARRY: String.raw`module vedic_mul4bit (
    input  [3:0] A, B,
    output [7:0] mult
);
    wire [3:0] q0, q1, q2, q3;
    wire [4:0] temp1, temp2, top;

    vedic_mul2bit V0 (A[1:0], B[1:0], q0);
    vedic_mul2bit V1 (A[3:2], B[1:0], q1);
    vedic_mul2bit V2 (A[1:0], B[3:2], q2);
    vedic_mul2bit V3 (A[3:2], B[3:2], q3);

    assign temp1 = {1'b0, q1} + {1'b0, q2};
    assign temp2 = temp1     + {3'b0, q0[3:2]};
    assign top   = {1'b0, q3} + {3'b0, temp2[3:2]};

    assign mult[1:0] = q0[1:0];
    assign mult[3:2] = temp2[1:0];
    assign mult[7:4] = top[3:0];

endmodule

module vedic_mul2bit (
    input  [1:0] A, B,
    output [3:0] val
);
    wire w0, w1, w2, w3, s, c;

    assign w0 = A[0] & B[0];
    assign w1 = A[1] & B[0];
    assign w2 = A[0] & B[1];
    assign w3 = A[1] & B[1];

    assign {c, s} = w1 + w2;

    assign val[0]     = w0;
    assign val[1]     = s;
    assign {val[3], val[2]} = w3 + c;

endmodule
`,
};
