import { Router, type IRouter } from "express";
import healthRouter from "./health";
import postsRouter from "./posts";
import zapierRouter from "./zapier";
import socialRouter from "./social";
import instagramRouter from "./instagram";

const router: IRouter = Router();

router.use(healthRouter);
router.use(postsRouter);
router.use(zapierRouter);
router.use(socialRouter);
router.use(instagramRouter);

export default router;
