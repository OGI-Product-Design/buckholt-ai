/* Screen Builder engine: build script: USER_ tables and procedures
 *
 * Lifted verbatim from Joe Gardner's screen-designer-v2.8.2.html (in this folder), script lines 3450-3602.
 * Brand-free file-format logic: keep it byte-for-byte in step with the original so the
 * .tpj/.tsd/.trv/.tst and journey JSON it writes stay identical. Do not restyle or "tidy" it.
 * test/screen-builder.js checks the outputs against the original tool.
 */
/* =================== Build: SQL script for USER_ tables =================== */
const Build = (() => {
  const NL = "\r\n";
  const b36 = n => n.toString(36).toUpperCase();
  function colType(p) {
    switch (p.type) {
      case "yesno": case "tick": return { sql: "[BIT]", param: "[BIT]", def: "(0)" };
      case "money": return { sql: "[MONEY]", param: "[MONEY]" };
      case "date": return { sql: "[DATETIME]", param: "[DATETIME]" };
      case "number": { const n = Math.min(18, Math.max(1, p.maxLength || 9)); return { sql: `[NUMERIC](${n},0)`, param: `[NUMERIC](${n},0)` }; }
      case "choice": return { sql: "[VARCHAR] (8)", param: "[VARCHAR] (8)", def: "('0')", list: p.list };
      default: { const n = p.multi && !p.maxLength ? 2000 : Math.min(8000, p.maxLength || 50); return { sql: `[VARCHAR] (${n})`, param: `[VARCHAR] (${n})` }; }
    }
  }
  function header(opt) {
    const { lob, desc, pt, type, ver, when } = opt;
    return [
      "", "GO", "SET NOCOUNT ON;", "GO", "SET ANSI_NULLS ON;", "GO", "SET QUOTED_IDENTIFIER ON;", "GO",
      "---------------------------------------------------------------------------",
      `-- LOB: '${lob}', Desc: '${desc}'`, `--       ProductType: ${pt}', Type: ${type}`, "--", `-- LOB Version: ${ver}`,
      "-- File: Screen Designer v2 build", `-- Generated on: ${when}`,
      "---------------------------------------------------------------------------", "GO",
      `EXECUTE [dbo].[ADMIN_SCRIPTS_ADD] 'Install LOB:[${lob}], productype:[${pt}], type:[${type}]', 'Version: [${ver}]';`, "GO",
      `IF NOT EXISTS(SELECT 1 FROM [dbo].[SYSTEM_LIST_PRODUCTTYPE] WHERE [PRODUCTTYPE_ID] = ${pt})`,
      "INSERT INTO [dbo].[SYSTEM_LIST_PRODUCTTYPE] ([PRODUCTTYPE_ID],[PRODUCTTYPE_DEBUG],[DELETED]) ",
      `VALUES (${pt}, '${desc.replace(/'/g, "''")}', 0);`, "GO",
      `IF NOT EXISTS (SELECT 1 FROM [dbo].[SYSTEM_LIST_PRODUCTTYPE_ALIAS] WHERE [PRODUCTTYPE_ID] = ${pt} AND [TYPE] = ${type})`,
      "INSERT INTO [dbo].[SYSTEM_LIST_PRODUCTTYPE_ALIAS] ([PRODUCTTYPE_ID],[ALIAS],[DELETED],[TYPE])", `VALUES (${pt}, '${lob}', 0, ${type});`, "GO",
      "------------------------------------------------------------------------------------------------------", "--Update version",
      "------------------------------------------------------------------------------------------------------", "    ",
      `IF NOT EXISTS (SELECT 1 FROM [dbo].[SYSTEM_LIST_PRODUCTTYPE_VERSION] WHERE [PRODUCTTYPE_ID] = ${pt} AND [TYPE] = ${type} AND [VERSION] = ${ver})`,
      "BEGIN", "  INSERT INTO [dbo].[SYSTEM_LIST_PRODUCTTYPE_VERSION] ([PRODUCTTYPE_ID], [VERSION], [CREATED_DATE], [LIVE], [TYPE])",
      `  VALUES (${pt}, ${ver}, getdate(), 1, ${type});`, "  ", "  UPDATE [dbo].[SYSTEM_LIST_PRODUCTTYPE_VERSION] ", "  SET LIVE = 0 ",
      `  WHERE [PRODUCTTYPE_ID] = ${pt} `, `    AND [TYPE] = ${type} `, `    AND [VERSION] < ${ver};`, "END", "GO", ""].join(NL);
  }
  function plan(D, gen) {
    const lob = D.project.name.toUpperCase();
    const pm = Project.model({ tpj: gen.tpj, tsd: gen.tsd });
    const objs = D.objects.filter(o => !o.deleted);
    const byFile = new Map(objs.map(o => [o.file, o]));
    const depth = o => { let d = 0, c = o; while (c && c.parent && byFile.get(c.parent) && d < 20) { d++; c = byFile.get(c.parent); } return d; };
    const tables = objs.map(o => {
      const key = o.name.toUpperCase(), table = `USER_${lob}_${key}`, idCol = `${lob}_${key}_ID`;
      const par = o.parent && byFile.get(o.parent);
      const parentCol = par ? `${lob}_${par.name.toUpperCase()}_ID` : "POLICY_DETAILS_ID";
      const tsd = pm.tsd.get(o.name) || [];
      const ord = new Map(tsd.map(f => [f.name, f.ordinal]));
      const dbc = Domain.dbColumns(o);
      const cols = o.props.filter(p => p.type !== "info" && p.column && !(p.deletedIn && p.deletedIn !== "next"))
        .sort((a, b) => (ord.get(a.name) ?? 1e6) - (ord.get(b.name) ?? 1e6))
        .map(p => Object.assign({ name: dbc.get(p.id) || p.column.toUpperCase(), prop: p, removed: p.deletedIn === "next" }, colType(p)));
      const skipped = o.props.filter(p => p.type !== "info" && !p.column && !p.deletedIn).map(p => p.name);
      return { o, key, table, idCol, parentCol, parent: par || null, parentTable: par ? `USER_${lob}_${par.name.toUpperCase()}` : "CUSTOMER_POLICY_DETAILS", cols, depth: depth(o), skipped, file: o.file };
    });
    tables.sort((a, b) => a.depth - b.depth || (a.o.order || 99) - (b.o.order || 99));
    return { lob, tables };
  }
  function tableSql(t, lob, uid) {
    const L = [], short = `U${lob}_${t.key}`;
    L.push("-----------------------", `-- SCREEN: ${t.key}, PARENT: ${t.parent ? t.parent.file : ""}, Filename: ${t.file}`, "-----------------------", "", "      ", "        ");
    L.push(`CREATE TABLE [dbo].[${t.table}] (\t`, `\t[${t.idCol}] [CHAR] (32) NOT NULL,`, "\t[HISTORY_ID] [INT] NOT NULL,", `\t[${t.parentCol}] [CHAR] (32) NOT NULL,`);
    t.cols.forEach(c => L.push(`\t[${c.name}] ${c.sql} NULL,${c.removed ? " -- marked deleted in this version" : ""}`));
    L.push("\t", "\t[USERINSTANCE] [INT] NULL", ") ON [PRIMARY]", "GO", "", "");
    L.push(`ALTER TABLE [dbo].[${t.table}] WITH NOCHECK ADD `, `\tCONSTRAINT [PK_U_${lob}_${t.key}] PRIMARY KEY  CLUSTERED `, "\t(", `\t\t[${t.idCol}],`, "\t\t[HISTORY_ID]", "\t)  ON [PRIMARY] ", "GO", "", "");
    t.cols.filter(c => c.def).forEach(c => L.push(`ALTER TABLE [dbo].[${t.table}] WITH NOCHECK ADD`, `\tCONSTRAINT [DF_${short}${uid()}] DEFAULT ${c.def} FOR [${c.name}]`, "GO"));
    L.push("GO", "", `CREATE  INDEX [IDX_${short}] ON [dbo].[${t.table}]([${t.parentCol}], [HISTORY_ID]) ON [PRIMARY]\t\t\t\t`, "GO\t", "");
    L.push(`GRANT  SELECT  ON [dbo].[${t.table}]  TO [TRANSACTORUSERS]`, "GO", "", `GRANT  SELECT  ON [dbo].[${t.table}]  TO [TRANSACTORPMUSERS]`, "GO", "", "", "");
    t.cols.filter(c => c.list).forEach(c => {
      const lb = c.list.replace(/^LIST_/, "");
      L.push(`ALTER TABLE [dbo].[${t.table}] ADD`, `\tCONSTRAINT [FK_${short}${uid()}] FOREIGN KEY`, "\t(", `\t\t[${c.name}]`, "    ", `\t) REFERENCES [dbo].[${c.list}] (`, `\t\t[${lb}_ID]`, "\t)\tNOT FOR REPLICATION", "\t", "GO");
    });
    L.push(`-- CREATE FK TO PARENT TABLE, PARENT = ${t.parent ? "USER_ table" : "CPD"}`, `ALTER TABLE [dbo].[${t.table}] ADD `, "",
      `\tCONSTRAINT [FK_${short}] FOREIGN KEY `, "\t(", `\t\t[${t.parentCol}],`, "\t\t[HISTORY_ID]", `\t) REFERENCES [dbo].[${t.parentTable}] (`,
      `\t\t[${t.parent ? t.parentCol : "POLICY_DETAILS_ID"}],`, "\t\t[HISTORY_ID]", "\t) NOT FOR REPLICATION", "GO\t", "\t", " ");
    const pre = (proc) => [`IF OBJECT_ID(N'[dbo].[${proc}]', N'P') IS NOT NULL`, `DROP PROCEDURE [dbo].[${proc}]`, "GO", "", "SET QUOTED_IDENTIFIER ON;", "GO", "SET ANSI_NULLS ON;", "GO", ""];
    const grant = (proc, split) => split ? [`GRANT  EXECUTE  ON [dbo].[${proc}]  TO [TRANSACTORUSERS]`, "GO", "", `GRANT  EXECUTE  ON [dbo].[${proc}]  TO [TRANSACTORPMUSERS]`, "GO"] : [`GRANT  EXECUTE  ON [dbo].[${proc}]  TO [TRANSACTORUSERS], [TRANSACTORPMUSERS]`, "GO"];
    // READ
    const rd = `USER_READ_${lob}_${t.key}`;
    L.push(...pre(rd), `CREATE PROCEDURE [dbo].[${rd}] (`, "", `@${t.parentCol} CHAR(32),`, "@HISTORY_ID INT    ", "  ", "", ")\t", "", "AS", "\t", "SELECT\t");
    L.push(`  ${t.table}.[${t.idCol}],`, `  ${t.table}.[HISTORY_ID],`, `  ${t.table}.[${t.parentCol}],`);
    t.cols.forEach(c => {
      if (c.list) { const lb = c.list.replace(/^LIST_/, ""), al = c.name.replace(/_ID$/, "") + "_ALIAS"; L.push(`  ISNULL(${al}.[${lb}_ID], '0') as ${c.name},`, `  ISNULL(${al}.[${lb}_DEBUG], '') as ${c.name.replace(/_ID$/, "")}_DEBUG,`); }
      else L.push(`  ${t.table}.[${c.name}],`);
    });
    L.push(`  ${t.table}.USERINSTANCE`, "FROM\t\t", `\t${t.table}`);
    t.cols.filter(c => c.list).forEach(c => { const lb = c.list.replace(/^LIST_/, ""), al = c.name.replace(/_ID$/, "") + "_ALIAS"; L.push(`\t  LEFT OUTER JOIN ${c.list} as ${al} ON ${t.table}.[${c.name}] = ${al}.[${lb}_ID]`); });
    L.push("WHERE", `  ${t.table}.${t.parentCol} = @${t.parentCol} `, `\tAND ${t.table}.HISTORY_ID = @HISTORY_ID      `, "    ", "ORDER BY", `\t${t.table}.USERINSTANCE ASC`, "\t\t", "GO", "", ...grant(rd, true), "", "    ");
    // SAVE
    const sv = `USER_SAVE_${lob}_${t.key}`;
    L.push(...pre(sv), `CREATE PROCEDURE [dbo].[${sv}]`, "", `@${t.idCol} [CHAR](32), `, "", "@HISTORY_ID [INT],", `@${t.parentCol} [CHAR](32),`);
    t.cols.forEach(c => L.push(`@${c.name} ${c.param},`));
    L.push("@USERINSTANCE [INT]", "", "AS", "", "INSERT INTO ", t.table, "(", `\t${t.idCol}, `, "", "\tHISTORY_ID,", `\t${t.parentCol},`);
    t.cols.forEach(c => L.push(`\t[${c.name}],`));
    L.push("\tUSERINSTANCE", ") VALUES (", `\t@${t.idCol}, `, "", "\t@HISTORY_ID,", `   @${t.parentCol},`);
    t.cols.forEach(c => L.push(`\t@${c.name},`));
    L.push("\t@USERINSTANCE", ")", "GO", "", ...grant(sv, true).map((x, i, a) => i === a.length - 1 ? "GO    " : x), "      ");
    // UPDATE
    const up = `USER_UPDATE_${lob}_${t.key}`;
    L.push(...pre(up), `CREATE PROCEDURE [dbo].[${up}]`, "", `@${t.idCol} [CHAR](32), `, "", "@HISTORY_ID [INT],    ", `@${t.parentCol} [CHAR](32),`);
    t.cols.forEach(c => L.push(`@${c.name} ${c.param},`));
    L.push("@USERINSTANCE [INT]", "", "AS", "", "SET NOCOUNT ON", "", "UPDATE", `  ${t.table}`, "SET", `  [${t.idCol}] = @${t.idCol},  `, "  ", "  [HISTORY_ID] = @HISTORY_ID,", `  [${t.parentCol}] = @${t.parentCol},`);
    t.cols.forEach(c => L.push(`  [${c.name}] = @${c.name},`));
    L.push("  [USERINSTANCE] = @USERINSTANCE", "WHERE", `  [${t.idCol}] = @${t.idCol}`, "", "  AND [HISTORY_ID] = @HISTORY_ID      ", "", "", "GO", "", ...grant(up, false), "  ", " ");
    // DELETE
    const dl = `USER_DELETE_${lob}_${t.key}`;
    L.push(...pre(dl), `CREATE PROCEDURE [dbo].[${dl}] (`, "", `@${t.idCol} [CHAR](32), `, "@HISTORY_ID INT    ", ")\t", "", "AS", "", "SET NOCOUNT ON", "",
      `DELETE ${t.table} WHERE [${t.idCol}] = @${t.idCol} AND [HISTORY_ID] = @HISTORY_ID`, "  ", "GO", "", ...grant(dl, false), "", "");
    return L.join(NL);
  }
  function dropProc(p, opt) {
    const { lob, pt, ver, when, type } = opt, name = `USER_DROP_BUILD_${lob}_${pt}_${ver}`;
    const L = ["------------------------------------------------------------------------------------------------------", "-- DROP PREV BUILD OBJECTS",
      "-- Execute procedure to drop LOB - created only for build script.", "------------------------------------------------------------------------------------------------------",
      `IF OBJECT_ID('[dbo].[${name}]', N'P') IS NOT NULL`, `  EXECUTE [dbo].[${name}] 'R2D2';`, "GO", "",
      "------------------------------------------------------------------------------------------------------", "-- Generate new USER_DROP_BUILD",
      "------------------------------------------------------------------------------------------------------", "    ", "",
      `IF OBJECT_ID(N'[dbo].[${name}]', N'P') IS NOT NULL`, `DROP PROCEDURE [dbo].[${name}]`, "GO", "", "SET QUOTED_IDENTIFIER ON; ", "GO", "SET ANSI_NULLS ON;", "GO", "",
      `CREATE PROCEDURE [dbo].[${name}] @DO_NOT_RUN_MANUALLY VARCHAR(4) WITH ENCRYPTION`, "AS", "BEGIN", "", "SET NOCOUNT ON;", "",
      "IF ISNULL(@DO_NOT_RUN_MANUALLY, '') <> 'R2D2'", "BEGIN", "  PRINT ('DO NOT RUN THIS PROC MANUALLY!!');", "  RETURN 0;", "END", "",
      `EXECUTE [dbo].[ADMIN_SCRIPTS_ADD] 'Clear LOB objects[${when}]:[USER_DROP_BUILD_${lob}], productype:[${pt}], type:[${type}]', 'Version: [${ver}]';`, "",
      "-------------------------------------------------------------------------------------", "-- drop USER_ tables", "-------------------------------------------------------------------------------------", "    "];
    const deepFirst = p.tables.slice().sort((a, b) => b.depth - a.depth);
    deepFirst.forEach(t => L.push("      ", "-----------------------", `-- SCREEN: ${t.key}, PARENT: ${t.parent ? t.parent.file : ""}`, "-----------------------   ", "", "      ", "------  Screen",
      `IF OBJECT_ID('[dbo].[${t.table}]', N'U') IS NOT NULL`, `DROP TABLE [dbo].[${t.table}];`));
    L.push("", "-------------------------------------------------------------------------------------", "-- drop LOB procedures", "-------------------------------------------------------------------------------------", "");
    deepFirst.forEach(t => {
      L.push("      ", "-----------------------", `-- SCREEN: ${t.key}, PARENT: ${t.parent ? t.parent.file : ""}`, "-----------------------      ", "      ", "------  Screen procedures");
      ["DELETE", "READ", "SAVE", "UPDATE"].forEach(k => L.push(`IF OBJECT_ID(N'[dbo].[USER_${k}_${lob}_${t.key}]', N'P') IS NOT NULL`, `DROP PROCEDURE [dbo].[USER_${k}_${lob}_${t.key}];`, "      "));
    });
    L.push("", "", "END", "GO", "  ", "",
      "------------------------------------------------------------------------------------------------------", "-- DROP PREV BUILD OBJECTS",
      "-- Execute procedure to drop LOB - created only for build script.", "------------------------------------------------------------------------------------------------------",
      `IF OBJECT_ID('[dbo].[${name}]', N'P') IS NOT NULL`, `  EXECUTE [dbo].[${name}] 'R2D2';`, "GO", "");
    return L.join(NL);
  }
  function script(D, gen, o) {
    const p = plan(D, gen);
    const r = TST.parse(gen.tpj.replace(/^\uFEFF/, ""));
    const d = new Date(), months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    const when = `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
    const opt = Object.assign({ lob: p.lob, desc: D.project.description || D.project.name, pt: +(TST.attr(r, "iD") || 0), type: +(TST.attr(r, "type") || 1), ver: gen.version, when }, o || {});
    let n = Math.floor(Date.now() / 1000) * 37 % 2821109907456; const uid = () => b36(n++).padStart(8, "0").slice(-8);
    const parts = [header(opt), dropProc(p, opt), "------------------------------------------------------------------------------------------------------",
      "-- User Tables ----- drop replaced with execution of USER_DROP_BUILD", "------------------------------------------------------------------------------------------------------", "", "    ", ""];
    p.tables.forEach(t => parts.push(tableSql(t, p.lob, uid)));
    if (opt.lists && opt.lists.length) { parts.push("------------------------------------------------------------------------------------------------------", "-- List tables (from Screen Designer Lists)", "------------------------------------------------------------------------------------------------------"); opt.lists.forEach(s => parts.push(s.replace(/^USE \[[^\]]+\]\r\nGO\r\n/, ""))); }
    const text = parts.join(NL);
    const stats = { tables: p.tables.length, columns: p.tables.reduce((s, t) => s + t.cols.length, 0), procs: p.tables.length * 4 + 1, listFks: p.tables.reduce((s, t) => s + t.cols.filter(c => c.list).length, 0), skipped: p.tables.flatMap(t => t.skipped.map(s => `${t.o.name}.${s}`)), opt, plan: p };
    return { text, stats };
  }
  function utf16(text) { const b = new Uint8Array(2 + text.length * 2); b[0] = 0xff; b[1] = 0xfe; for (let i = 0; i < text.length; i++) { const c = text.charCodeAt(i); b[2 + i * 2] = c & 255; b[3 + i * 2] = c >> 8; } return b; }
  return { script, utf16, plan };
})();
