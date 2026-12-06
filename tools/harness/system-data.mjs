// The Cypher System's document defaults in template.json's shape, for every harness script.
// Up to 3.5.2 the system ships template.json; from its Data Models rework (develop, after 3.5.2)
// it doesn't, so the defaults are computed from the models' schemas instead.
import fs from "node:fs";
import path from "node:path";
import {pathToFileURL} from "node:url";

/** Minimal stand-ins for foundry.data.fields: just enough to compute initial values. */
class Field {
  constructor(options = {}) {
    this.options = options;
  }
  get fallback() {
    return null;
  }
  getInitial() {
    const initial = this.options.initial;
    if (typeof initial === "function") return initial();
    return initial === undefined ? this.fallback : structuredClone(initial);
  }
}
class StringField extends Field { get fallback() { return ""; } }
class BooleanField extends Field { get fallback() { return false; } }
class HTMLField extends StringField {}
class SchemaField extends Field {
  constructor(fields, options) {
    super(options);
    this.fields = fields;
  }
  getInitial() {
    return Object.fromEntries(Object.entries(this.fields).map(([k, f]) => [k, f.getInitial()]));
  }
}
class ArrayField extends Field {
  constructor(element, options) {
    super(options);
    this.element = element;
  }
  get fallback() { return []; }
}
const FIELDS = {Field, StringField, BooleanField, HTMLField, SchemaField, ArrayField,
  NumberField: Field, FilePathField: Field, DocumentUUIDField: Field, AlphaField: Field};

/** Defaults for every document type, as {Actor: {types, templates, pc: {...}}, Item: {...}}. */
export async function loadSystemTemplate(CS) {
  const json = path.join(CS, "template.json");
  if (fs.existsSync(json)) return JSON.parse(fs.readFileSync(json, "utf8"));

  const g = globalThis;
  g.foundry ??= {};
  g.foundry.data = {...g.foundry.data, fields: new Proxy(FIELDS, {get: (t, k) => t[k] ?? Field})};
  g.foundry.abstract = {...g.foundry.abstract, TypeDataModel: g.foundry.abstract?.TypeDataModel ?? class {}};
  g.CONFIG ??= {};
  g.CONFIG.Actor ??= {};
  g.CONFIG.Item ??= {};
  const models = path.join(CS, "module/datamodels");
  (await import(pathToFileURL(path.join(models, "actors/index.js")).href)).initActorModels();
  (await import(pathToFileURL(path.join(models, "items/index.js")).href)).initItemModels();

  const defaults = dataModels => {
    const out = {types: Object.keys(dataModels), templates: {}};
    for (const [type, Model] of Object.entries(dataModels)) out[type] = new SchemaField(Model.defineSchema()).getInitial();
    return out;
  };
  return {Actor: defaults(g.CONFIG.Actor.dataModels), Item: defaults(g.CONFIG.Item.dataModels)};
}
