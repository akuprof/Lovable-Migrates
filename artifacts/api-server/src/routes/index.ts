import { Router, type IRouter } from "express";
import healthRouter from "./health";
import postsRouter from "./posts";
import zapierRouter from "./zapier";

const router: IRouter = Router();

router.use(healthRouter);
router.use(postsRouter);
router.use(zapierRouter);

export default router;
