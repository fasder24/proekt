export type Vector2={x:number;y:number};
export type PhysicsModule="kinematics"|"dynamics"|"energy";
export type SimulationStatus="running"|"paused";
export type SceneConfig={version:1;module:PhysicsModule;parameters:Record<string,number|boolean>};