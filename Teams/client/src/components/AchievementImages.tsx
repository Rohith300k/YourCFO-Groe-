import { lazy } from "react";

// Lazy load achievement images to improve initial bundle size
const achievementImages = {
  EarlyBird: lazy(() => import("@assets/generated_images/Early_Bird_cartoon_professional_41b62db8.png").then(module => ({ default: () => <img src={module.default} alt="Early Bird" className="w-16 h-16 rounded-full" /> }))),
  FirstTimer: lazy(() => import("@assets/generated_images/First_Timer_cartoon_professional_8717cd1a.png").then(module => ({ default: () => <img src={module.default} alt="First Timer" className="w-16 h-16 rounded-full" /> }))),
  TaskMaster: lazy(() => import("@assets/generated_images/Task_Master_cartoon_professional_d2e579f8.png").then(module => ({ default: () => <img src={module.default} alt="Task Master" className="w-16 h-16 rounded-full" /> }))),
  SpeedDemon: lazy(() => import("@assets/generated_images/Speed_Demon_cartoon_professional_d82f6544.png").then(module => ({ default: () => <img src={module.default} alt="Speed Demon" className="w-16 h-16 rounded-full" /> }))),
  NightOwl: lazy(() => import("@assets/generated_images/Night_Owl_cartoon_professional_23ae0d0f.png").then(module => ({ default: () => <img src={module.default} alt="Night Owl" className="w-16 h-16 rounded-full" /> }))),
  Multitasker: lazy(() => import("@assets/generated_images/Multitasker_cartoon_professional_2ddea03b.png").then(module => ({ default: () => <img src={module.default} alt="Multitasker" className="w-16 h-16 rounded-full" /> }))),
  Perfectionist: lazy(() => import("@assets/generated_images/Perfectionist_cartoon_professional_e73576c6.png").then(module => ({ default: () => <img src={module.default} alt="Perfectionist" className="w-16 h-16 rounded-full" /> }))),
  TeamPlayer: lazy(() => import("@assets/generated_images/Team_Player_cartoon_professional_aff4a4f0.png").then(module => ({ default: () => <img src={module.default} alt="Team Player" className="w-16 h-16 rounded-full" /> }))),
  GoalCrusher: lazy(() => import("@assets/generated_images/Goal_Crusher_cartoon_professional_54eed68d.png").then(module => ({ default: () => <img src={module.default} alt="Goal Crusher" className="w-16 h-16 rounded-full" /> }))),
  ConsistencyKing: lazy(() => import("@assets/generated_images/Consistency_King_cartoon_professional_e0c69c11.png").then(module => ({ default: () => <img src={module.default} alt="Consistency King" className="w-16 h-16 rounded-full" /> }))),
  FocusMaster: lazy(() => import("@assets/generated_images/Focus_Master_cartoon_professional_a8a84c9b.png").then(module => ({ default: () => <img src={module.default} alt="Focus Master" className="w-16 h-16 rounded-full" /> }))),
  MarathonWorker: lazy(() => import("@assets/generated_images/Marathon_Worker_cartoon_professional_026e16aa.png").then(module => ({ default: () => <img src={module.default} alt="Marathon Worker" className="w-16 h-16 rounded-full" /> }))),
  TimeSaver: lazy(() => import("@assets/generated_images/Time_Saver_cartoon_professional_93231c29.png").then(module => ({ default: () => <img src={module.default} alt="Time Saver" className="w-16 h-16 rounded-full" /> }))),
  EfficiencyExpert: lazy(() => import("@assets/generated_images/Efficiency_Expert_cartoon_professional_e67dfe0c.png").then(module => ({ default: () => <img src={module.default} alt="Efficiency Expert" className="w-16 h-16 rounded-full" /> }))),
  DeadlineDestroyer: lazy(() => import("@assets/generated_images/Deadline_Destroyer_cartoon_professional_7bc03ab9.png").then(module => ({ default: () => <img src={module.default} alt="Deadline Destroyer" className="w-16 h-16 rounded-full" /> }))),
  ProblemSolver: lazy(() => import("@assets/generated_images/Problem_Solver_cartoon_professional_90972727.png").then(module => ({ default: () => <img src={module.default} alt="Problem Solver" className="w-16 h-16 rounded-full" /> }))),
  GettingStarted: lazy(() => import("@assets/generated_images/Getting_Started_cartoon_professional_f4c405c8.png").then(module => ({ default: () => <img src={module.default} alt="Getting Started" className="w-16 h-16 rounded-full" /> }))),
  Committed: lazy(() => import("@assets/generated_images/Committed_Worker_cartoon_professional_3b169c88.png").then(module => ({ default: () => <img src={module.default} alt="Committed Worker" className="w-16 h-16 rounded-full" /> }))),
  DailyWarrior: lazy(() => import("@assets/generated_images/Daily_Warrior_cartoon_professional_b0df7f72.png").then(module => ({ default: () => <img src={module.default} alt="Daily Warrior" className="w-16 h-16 rounded-full" /> }))),
  Legend: lazy(() => import("@assets/generated_images/Legend_cartoon_professional_4d917f91.png").then(module => ({ default: () => <img src={module.default} alt="Legend" className="w-16 h-16 rounded-full" /> }))),
  WeekendWarrior: lazy(() => import("@assets/generated_images/Weekend_Warrior_cartoon_professional_e72d95a1.png").then(module => ({ default: () => <img src={module.default} alt="Weekend Warrior" className="w-16 h-16 rounded-full" /> }))),
  StreakMaster: lazy(() => import("@assets/generated_images/Streak_Master_cartoon_professional_c2e48d5f.png").then(module => ({ default: () => <img src={module.default} alt="Streak Master" className="w-16 h-16 rounded-full" /> }))),
  Unstoppable: lazy(() => import("@assets/generated_images/Unstoppable_cartoon_professional_b6d1b00d.png").then(module => ({ default: () => <img src={module.default} alt="Unstoppable" className="w-16 h-16 rounded-full" /> }))),
  ConsistencyMachine: lazy(() => import("@assets/generated_images/Consistency_Machine_cartoon_professional_2b446ee5.png").then(module => ({ default: () => <img src={module.default} alt="Consistency Machine" className="w-16 h-16 rounded-full" /> }))),
  ProductivityKing: lazy(() => import("@assets/generated_images/Productivity_King_cartoon_professional_a51080fe.png").then(module => ({ default: () => <img src={module.default} alt="Productivity King" className="w-16 h-16 rounded-full" /> }))),
  PointCollector: lazy(() => import("@assets/generated_images/Point_Collector_cartoon_professional_3d8120ab.png").then(module => ({ default: () => <img src={module.default} alt="Point Collector" className="w-16 h-16 rounded-full" /> }))),
  PointMaster: lazy(() => import("@assets/generated_images/Point_Master_cartoon_professional_ad722a03.png").then(module => ({ default: () => <img src={module.default} alt="Point Master" className="w-16 h-16 rounded-full" /> }))),
  Centurion: lazy(() => import("@assets/generated_images/Centurion_cartoon_professional_028153c2.png").then(module => ({ default: () => <img src={module.default} alt="Centurion" className="w-16 h-16 rounded-full" /> }))),
  Explorer: lazy(() => import("@assets/generated_images/Explorer_cartoon_professional_550494d2.png").then(module => ({ default: () => <img src={module.default} alt="Explorer" className="w-16 h-16 rounded-full" /> }))),
  Creative: lazy(() => import("@assets/generated_images/Creative_Worker_cartoon_professional_def4d9b7.png").then(module => ({ default: () => <img src={module.default} alt="Creative Worker" className="w-16 h-16 rounded-full" /> }))),
  Organizer: lazy(() => import("@assets/generated_images/Organizer_cartoon_professional_357086a4.png").then(module => ({ default: () => <img src={module.default} alt="Organizer" className="w-16 h-16 rounded-full" /> }))),
  Focused: lazy(() => import("@assets/generated_images/Focused_Worker_cartoon_professional_8fd38704.png").then(module => ({ default: () => <img src={module.default} alt="Focused Worker" className="w-16 h-16 rounded-full" /> }))),
};

// Direct image imports for immediate use (keep the most commonly used ones)
import EarlyBirdImage from "@assets/generated_images/Early_Bird_cartoon_professional_41b62db8.png";
import FirstTimerImage from "@assets/generated_images/First_Timer_cartoon_professional_8717cd1a.png";
import TaskMasterImage from "@assets/generated_images/Task_Master_cartoon_professional_d2e579f8.png";
import SpeedDemonImage from "@assets/generated_images/Speed_Demon_cartoon_professional_d82f6544.png";
import NightOwlImage from "@assets/generated_images/Night_Owl_cartoon_professional_23ae0d0f.png";
import MultitaskerImage from "@assets/generated_images/Multitasker_cartoon_professional_2ddea03b.png";
import PerfectionistImage from "@assets/generated_images/Perfectionist_cartoon_professional_e73576c6.png";
import TeamPlayerImage from "@assets/generated_images/Team_Player_cartoon_professional_aff4a4f0.png";
import GoalCrusherImage from "@assets/generated_images/Goal_Crusher_cartoon_professional_54eed68d.png";
import ConsistencyKingImage from "@assets/generated_images/Consistency_King_cartoon_professional_e0c69c11.png";
import FocusMasterImage from "@assets/generated_images/Focus_Master_cartoon_professional_a8a84c9b.png";
import MarathonWorkerImage from "@assets/generated_images/Marathon_Worker_cartoon_professional_026e16aa.png";
import TimeSaverImage from "@assets/generated_images/Time_Saver_cartoon_professional_93231c29.png";
import EfficiencyExpertImage from "@assets/generated_images/Efficiency_Expert_cartoon_professional_e67dfe0c.png";
import DeadlineDestroyerImage from "@assets/generated_images/Deadline_Destroyer_cartoon_professional_7bc03ab9.png";
import ProblemSolverImage from "@assets/generated_images/Problem_Solver_cartoon_professional_90972727.png";
import GettingStartedImage from "@assets/generated_images/Getting_Started_cartoon_professional_f4c405c8.png";
import CommittedImage from "@assets/generated_images/Committed_Worker_cartoon_professional_3b169c88.png";
import DailyWarriorImage from "@assets/generated_images/Daily_Warrior_cartoon_professional_b0df7f72.png";
import LegendImage from "@assets/generated_images/Legend_cartoon_professional_4d917f91.png";
import WeekendWarriorImage from "@assets/generated_images/Weekend_Warrior_cartoon_professional_e72d95a1.png";
import StreakMasterImage from "@assets/generated_images/Streak_Master_cartoon_professional_c2e48d5f.png";
import UnstoppableImage from "@assets/generated_images/Unstoppable_cartoon_professional_b6d1b00d.png";
import ConsistencyMachineImage from "@assets/generated_images/Consistency_Machine_cartoon_professional_2b446ee5.png";
import ProductivityKingImage from "@assets/generated_images/Productivity_King_cartoon_professional_a51080fe.png";
import PointCollectorImage from "@assets/generated_images/Point_Collector_cartoon_professional_3d8120ab.png";
import PointMasterImage from "@assets/generated_images/Point_Master_cartoon_professional_ad722a03.png";
import CenturionImage from "@assets/generated_images/Centurion_cartoon_professional_028153c2.png";
import ExplorerImage from "@assets/generated_images/Explorer_cartoon_professional_550494d2.png";
import CreativeImage from "@assets/generated_images/Creative_Worker_cartoon_professional_def4d9b7.png";
import OrganizerImage from "@assets/generated_images/Organizer_cartoon_professional_357086a4.png";
import FocusedImage from "@assets/generated_images/Focused_Worker_cartoon_professional_8fd38704.png";

export {
  achievementImages,
  EarlyBirdImage,
  FirstTimerImage,
  TaskMasterImage,
  SpeedDemonImage,
  NightOwlImage,
  MultitaskerImage,
  PerfectionistImage,
  TeamPlayerImage,
  GoalCrusherImage,
  ConsistencyKingImage,
  FocusMasterImage,
  MarathonWorkerImage,
  TimeSaverImage,
  EfficiencyExpertImage,
  DeadlineDestroyerImage,
  ProblemSolverImage,
  GettingStartedImage,
  CommittedImage,
  DailyWarriorImage,
  LegendImage,
  WeekendWarriorImage,
  StreakMasterImage,
  UnstoppableImage,
  ConsistencyMachineImage,
  ProductivityKingImage,
  PointCollectorImage,
  PointMasterImage,
  CenturionImage,
  ExplorerImage,
  CreativeImage,
  OrganizerImage,
  FocusedImage,
};